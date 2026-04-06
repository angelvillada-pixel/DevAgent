import mongoose from 'mongoose';
import { Query } from './models/Query';
import dotenv from 'dotenv';
dotenv.config();

async function test() {
  await mongoose.connect(process.env.MONGODB_URI!);
  console.log('Conectado');
  const doc = await Query.create({ 
    request_id: 'test-123',
    user_message: 'test directo',
    task_type: 'test',
    selected_model: 'test',
    final_answer: 'test',
    reasoning_analysis: 'test'
  });
  console.log('Guardado:', doc._id);
  const all = await Query.find({});
  console.log('Total documentos:', all.length);
  await mongoose.disconnect();
}

test().catch(console.error);