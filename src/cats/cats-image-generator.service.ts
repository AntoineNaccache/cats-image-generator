import { Mistral } from '@mistralai/mistralai';
import { FruitCatAgentConfig, RenaissanceCatAgentConfig, RenaissancePainting } from '../../config/config';
import { type ToolFileChunk, type ImageURLChunk, type MessageOutputEntry } from "@mistralai/mistralai/models/components/index.js";
import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { fetchRandomRenaissancePainting } from './met-museum';

const BUCKET = 'cat-images';

type AgentConfig = FruitCatAgentConfig | RenaissanceCatAgentConfig;

@Injectable()
export class CatsImagesGenerator {
  fruit_config = new FruitCatAgentConfig();
  renaissance_config = new RenaissanceCatAgentConfig();
  client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY });
  filename?: string;

  constructor(private supabaseService: SupabaseService) {}

  private async generateAndUpload(
    agentConfig: AgentConfig,
    instructions: string,
    storagePath: string,
    inputs: any,
  ): Promise<{ buffer: Buffer; publicUrl: string }> {
    const agent = await this.client.beta.agents.create({
      model: agentConfig.model,
      name: agentConfig.agent_name,
      description: agentConfig.description,
      instructions,
      tools: agentConfig.tools,
    });

    const conversation = await this.client.beta.conversations.start({
      agentId: agent.id,
      inputs,
    });

    const messageOutput = conversation.outputs.find(
      (entry) => entry.type === 'message.output',
    ) as MessageOutputEntry | undefined;

    if (!messageOutput) {
      throw new Error(`No message.output in conversation. Got: ${conversation.outputs.map(o => o.type).join(', ')}`);
    }

    const content = messageOutput.content;

    if (typeof content === 'string') {
      throw new Error(`Unexpected string content in message output: "${content.slice(0, 200)}"`);
    }

    const fileChunk = content.find(
      (c): c is ToolFileChunk => 'fileId' in (c as object),
    );

    if (fileChunk) {
      const fileStream = await this.client.files.download({ fileId: fileChunk.fileId });

      const reader = fileStream.getReader();
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      const buffer = Buffer.concat(chunks);

      const { error } = await this.supabaseService
        .getClient()
        .storage
        .from(BUCKET)
        .upload(storagePath, buffer, { contentType: 'image/png' });

      if (error) throw new Error(`Failed to upload image: ${error.message}`);

      const { data } = this.supabaseService
        .getClient()
        .storage
        .from(BUCKET)
        .getPublicUrl(storagePath);

      this.filename = data.publicUrl;
      return { buffer, publicUrl: data.publicUrl };
    }

    // Fallback: image returned as a URL chunk instead of a downloadable file
    const imageUrlChunk = content.find(
      (c): c is ImageURLChunk => 'imageUrl' in (c as object),
    );

    if (imageUrlChunk) {
      const url = typeof imageUrlChunk.imageUrl === 'string'
        ? imageUrlChunk.imageUrl
        : imageUrlChunk.imageUrl.url;

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Failed to fetch image from URL: ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());

      const { error } = await this.supabaseService
        .getClient()
        .storage
        .from(BUCKET)
        .upload(storagePath, buffer, { contentType: 'image/png' });

      if (error) throw new Error(`Failed to upload image: ${error.message}`);

      const { data } = this.supabaseService
        .getClient()
        .storage
        .from(BUCKET)
        .getPublicUrl(storagePath);

      this.filename = data.publicUrl;
      return { buffer, publicUrl: data.publicUrl };
    }

    const contentTypes = content.map(c => (c as any).type ?? 'unknown').join(', ');
    throw new Error(`No image in message output. Content types: [${contentTypes}]`);
  }

  async generate_image(cat?: { name: string; age: number; breed: string }): Promise<{ buffer: Buffer; publicUrl: string }> {
    const instructions = this.fruit_config.generateSystemPrompt(cat);
    const storagePath = `${this.fruit_config.chosen_fruit}_${Date.now()}.png`;
    return this.generateAndUpload(this.fruit_config, instructions, storagePath, this.fruit_config.userMessage);
  }

  private async describePainting(imageUrl: string): Promise<string> {
    const response = await this.client.chat.complete({
      model: 'pixtral-large-latest',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image_url', imageUrl: { url: imageUrl } },
            { type: 'text', text: 'Describe this Renaissance painting in detail: its style, color palette, lighting, composition, mood, and atmosphere. Focus on visual elements that would help recreate the same aesthetic in a new painting.' },
          ],
        },
      ],
    });
    const content = response.choices?.[0]?.message?.content;
    return typeof content === 'string' ? content : '';
  }

  async generate_renaissance_portrait(): Promise<{ buffer: Buffer; publicUrl: string; breed: string; age: number; painting: RenaissancePainting }> {
    const painting = await fetchRandomRenaissancePainting();
    const breed = this.renaissance_config.randomBreed();
    const age = this.renaissance_config.randomAge();

    let instructions = this.renaissance_config.generateSystemPrompt(painting, breed);

    if (painting.imageUrl) {
      const visualDescription = await this.describePainting(painting.imageUrl);
      if (visualDescription) {
        instructions += `\n\nVisual analysis of the source painting:\n${visualDescription}`;
      }
    }

    const storagePath = `renaissance_${Date.now()}.png`;
    const { buffer, publicUrl } = await this.generateAndUpload(
      this.renaissance_config,
      instructions,
      storagePath,
      'Generate a Renaissance cat portrait following your system instructions.',
    );
    return { buffer, publicUrl, breed, age, painting };
  }
}
