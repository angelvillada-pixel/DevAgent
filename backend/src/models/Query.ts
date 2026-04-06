import mongoose, { Schema, Document } from 'mongoose';

export interface IQuery extends Document {
  request_id: string;
  user_message: string;
  task_type: string;
  selected_model: string;
  final_answer: string;
  reasoning_analysis: string;
  createdAt: Date;
}

const QuerySchema = new Schema({
  request_id: { type: String },
  user_message: { type: String },
  task_type: { type: String },
  selected_model: { type: String },
  final_answer: { type: String },
  reasoning_analysis: { type: String },
  createdAt: { type: Date, default: Date.now },
});

export const Query = mongoose.model<IQuery>('Query', QuerySchema);