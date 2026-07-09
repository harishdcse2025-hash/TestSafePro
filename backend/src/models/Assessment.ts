import mongoose, { Schema, Document } from 'mongoose';

export interface IAssessment extends Document {
  title: string;
  durationMinutes: number;
  questionCount: number;
  status: 'PENDING' | 'COMPLETED' | 'IN_PROGRESS';
  candidateId: string;
}

const AssessmentSchema: Schema = new Schema({
  title: { type: String, required: true },
  durationMinutes: { type: Number, required: true },
  questionCount: { type: Number, required: true },
  status: { type: String, enum: ['PENDING', 'COMPLETED', 'IN_PROGRESS'], default: 'PENDING' },
  candidateId: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model<IAssessment>('Assessment', AssessmentSchema);
