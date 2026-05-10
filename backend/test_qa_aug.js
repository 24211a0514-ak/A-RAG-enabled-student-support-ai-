import { pipeline } from '@xenova/transformers';

async function testQA() {
    const qa = await pipeline('question-answering', 'Xenova/distilbert-base-cased-distilled-squad');
    const context = `[Category: documents] [Dept: All] [Year: All] - title: 2-2 Time Table.pdf | description: The Mid-term examinations for the 2nd year 2nd semester students will commence on 15th April 2026.`;
    
    // Test 1: Natural Query
    const res1 = await qa('When are the mid-term exams?', context);
    console.log("Test 1 (Natural):", res1);
    
    // Test 2: Augmented Query
    const res2 = await qa('[User is a 2 year student from cse department] When are the mid-term exams?', context);
    console.log("Test 2 (Augmented):", res2);
}

testQA().catch(console.error);
