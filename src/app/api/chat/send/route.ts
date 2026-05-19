import { type NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth/auth';
import { conversationRepository, messageRepository, modelRepository } from '@/server/db/repositories';

const MESSAGE_CONTEXT_LIMIT = 50;

interface ChatRequestBody {
  conversationId: string;
  message: string;
}

interface UpstreamBody {
  model: string;
  endpoint: string;
  messages: { role: string; content: string }[];
  provider: string;
  apiKey: string;
  max_tokens?: number;
}

function fetchUpstream(body: UpstreamBody): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (body.provider === 'anthropic') {
    headers['x-api-key'] = body.apiKey;
    headers['anthropic-version'] = '2023-06-01';
  } else {
    headers['Authorization'] = `Bearer ${body.apiKey}`;
  }

  return fetch(body.endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: body.model,
      messages: body.messages,
      max_tokens: body.max_tokens || 4096,
      stream: true,
    }),
    signal: AbortSignal.timeout(120000),
  });
}

function parseStream(buffer: string, provider: string, fullContent: string, controller: ReadableStreamDefaultController): string {
  const lines = buffer.split('\n');

  for (const line of lines) {
    if (!line.startsWith('data: ')) continue;

    if (provider === 'anthropic') {
      try {
        const parsed = JSON.parse(line.slice(6));
        if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
          fullContent += parsed.delta.text;
          controller.enqueue(new TextEncoder().encode(`data: ${parsed.delta.text}\n\n`));
        }
      } catch { /* skip unparseable lines */ }
    } else {
      const data = line.slice(6);
      if (data === '[DONE]') {
        controller.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
        continue;
      }
      try {
        const parsed = JSON.parse(data);
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) {
          fullContent += delta;
          controller.enqueue(new TextEncoder().encode(`data: ${delta}\n\n`));
        }
      } catch { /* skip unparseable lines */ }
    }
  }

  return fullContent;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body: ChatRequestBody = await request.json();
    const { conversationId, message } = body;

    if (!conversationId || !message) {
      return NextResponse.json({ error: 'conversationId and message are required' }, { status: 400 });
    }

    // Single DB query for ownership check + data fetch
    const conversation = await conversationRepository.findById(conversationId);
    if (!conversation || conversation.userId !== session.user.id) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    const model = await modelRepository.findById(conversation.modelId);
    if (!model) {
      return NextResponse.json({ error: 'Model not found' }, { status: 404 });
    }

    const decryptedApiKey = modelRepository.getDecryptedApiKey(model);

    await messageRepository.create({
      conversationId,
      role: 'user',
      content: message,
    });

    const previousMessages = await messageRepository.findByConversationId(conversationId);
    const messagesForApi = previousMessages
      .slice(-MESSAGE_CONTEXT_LIMIT)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    const provider = model.provider as 'openai' | 'anthropic' | 'custom';

    const upstreamResponse = await fetchUpstream({
      model: model.name,
      endpoint: model.endpoint,
      messages: messagesForApi,
      provider,
      apiKey: decryptedApiKey,
    });

    if (!upstreamResponse.ok) {
      const errorText = await upstreamResponse.text();
      return NextResponse.json(
        { error: `Upstream error: ${upstreamResponse.status} ${errorText}` },
        { status: 502 }
      );
    }

    if (!upstreamResponse.body) {
      return NextResponse.json({ error: 'No stream body from upstream' }, { status: 502 });
    }

    const stream = new ReadableStream({
      async start(controller) {
        let fullContent = '';
        const reader = upstreamResponse.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            // Keep the last incomplete line in buffer; process complete lines
            const lastNewline = buffer.lastIndexOf('\n');
            if (lastNewline === -1) continue;

            const complete = buffer.slice(0, lastNewline + 1);
            buffer = buffer.slice(lastNewline + 1);
            fullContent = parseStream(complete, provider, fullContent, controller);
          }

          // Process remaining buffer
          if (buffer) {
            fullContent = parseStream(buffer, provider, fullContent, controller);
          }
        } finally {
          reader.releaseLock();

          if (fullContent) {
            await Promise.all([
              messageRepository.create({
                conversationId,
                role: 'assistant',
                content: fullContent,
              }),
              conversationRepository.updateTimestamp(conversationId),
            ]);
          }

          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat stream error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
