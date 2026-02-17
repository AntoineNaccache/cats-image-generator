import { Mistral } from '@mistralai/mistralai';
//import { ConversationRequest } from "@mistralai/mistralai/models/components";
import { AgentConfig } from '../../config/config';
import { config } from 'dotenv';

import *  as fs from 'fs';
import { type ToolFileChunk, type MessageOutputEntry, type ConversationResponse, Type } from "@mistralai/mistralai/models/components/index.js";

import type { Agent } from '@mistralai/mistralai/models/components/index.js';
import { Injectable } from '@nestjs/common';



config();

@Injectable()
export class CatsImagesGenerator{
    agent_config=new AgentConfig();
    client = new Mistral({
  apiKey: process.env.MISTRAL_API_KEY,
});
    agent?:Agent;
    conversation?:ConversationResponse
    filename?:string

static async saveStreamToFile(stream: ReadableStream<Uint8Array>, filePath: string): Promise<void> {
    const reader = stream.getReader();
    const writableStream = fs.createWriteStream(filePath);

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        writableStream.write(Buffer.from(value));
    }

    writableStream.end();
}

async create_agent(){
    this.agent = await this.client.beta.agents.create({
    model:this.agent_config.model,
    name:this.agent_config.agent_name,
    description:this.agent_config.description,
    instructions:this.agent_config.generate_agent_system_prompt(),
    tools:this.agent_config.tools
})};

async generate_image(){

    await this.create_agent();
    if (!this.agent) throw new Error("Failed to create agent")
    this.conversation = await this.client.beta.conversations.start({
      agentId: this.agent.id,
      inputs:"Generate the image according to your system prompt.",
      //store:false
});

// Conversation content retrieval, and call the `saveStreamToFile` function.

const toolExecution = this.conversation.outputs.find(
    (entry) => entry.type === 'tool.execution'
);

const messageOutput = this.conversation.outputs.find(
    (entry) => entry.type === 'message.output'
) as MessageOutputEntry;

const messageOutputEntry = messageOutput;
const chosen_fruit= this.agent_config.chosen_fruit;
const time=  Date.now();



const chunk = messageOutputEntry.content[1];

if (typeof(chunk) != "string" && 'fileId' in chunk) {
    const fileChunk = chunk as ToolFileChunk;
    const fileStream = await this.client.files.download({ fileId: fileChunk.fileId });
    //save_to_disk
    this.filename=`./generated_images/${chosen_fruit}_${time}.png`;
    const reader = fileStream.getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    }
    const buffer = Buffer.concat(chunks);
    fs.writeFileSync(this.filename, buffer);
    return buffer;


    //save_to_disk
    //await CatsImagesGenerator.saveStreamToFile(fileStream, `./generated_images/${chosen_fruit}_${time}.png`);
}

 throw new Error("No image in response");

    
}



}
