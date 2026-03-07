import { Mistral } from '@mistralai/mistralai';
import { AgentConfig } from '../../config/config';
import { type ToolFileChunk, type MessageOutputEntry } from "@mistralai/mistralai/models/components/index.js";
import type { Agent } from '@mistralai/mistralai/models/components/index.js';
import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

const BUCKET = 'cat-images';

@Injectable()
export class CatsImagesGenerator {
  agent_config = new AgentConfig();
  client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY });
  agent?: Agent;
  filename?: string;

  constructor(private supabaseService: SupabaseService) {}

  async create_agent(cat?: { name: string; age: number; breed: string }) {
    this.agent = await this.client.beta.agents.create({
      model: this.agent_config.model,
      name: this.agent_config.agent_name,
      description: this.agent_config.description,
      instructions: this.agent_config.generate_agent_system_prompt(cat),
      tools: this.agent_config.tools,
    });
  }

  async generate_image(cat?: { name: string; age: number; breed: string }): Promise<Buffer> {
    await this.create_agent(cat);
    if (!this.agent) throw new Error('Failed to create agent');

    const conversation = await this.client.beta.conversations.start({
      agentId: this.agent.id,
      inputs: 'Generate the image according to your system prompt.',
    });

    const messageOutput = conversation.outputs.find(
      (entry) => entry.type === 'message.output',
    ) as MessageOutputEntry;

    const chunk = messageOutput.content[1];

    if (typeof chunk !== 'string' && 'fileId' in chunk) {
      const fileChunk = chunk as ToolFileChunk;
      const fileStream = await this.client.files.download({ fileId: fileChunk.fileId });

      const reader = fileStream.getReader();
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
      }
      const buffer = Buffer.concat(chunks);

      // Upload to Supabase Storage
      const storagePath = `${this.agent_config.chosen_fruit}_${Date.now()}.png`;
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
      return buffer;
    }

    throw new Error('No image in response');
  }
}
