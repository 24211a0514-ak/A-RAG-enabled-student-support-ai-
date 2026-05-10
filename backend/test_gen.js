import { pipeline } from '@xenova/transformers';

async function testGenerativeQA() {
    console.log("Loading text2text generator...");
    const generator = await pipeline('text2text-generation', 'Xenova/LaMini-Flan-T5-248M');
    
    const context = `[Category: events] Event: traditional day is scheduled on 2026-04-26 at 10:00. [Category: hackathons] Hackathon innnovat3 on 2026-04-22 at bvrit college ece department.`;
    
    const prompt = `Use the following context to answer the question clearly in a full sentence.\nContext: ${context}\nQuestion: When is the traditional day and the hackathon?`;
    
    console.log("Generating answer...");
    const result = await generator(prompt, { max_new_tokens: 100 });
    console.log("Result:", result);
}

testGenerativeQA().catch(console.error);
