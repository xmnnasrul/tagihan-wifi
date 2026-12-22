import { Schema, model, Document, models, Model, Types } from 'mongoose';

export interface INote extends Document {
  ownerId: Types.ObjectId;
  customerId: Types.ObjectId | null;
  text: string;
  completed: boolean;
  pinned: boolean;
  remindOn: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const NoteSchema = new Schema<INote>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', default: null },
    text: { type: String, required: true, trim: true, maxlength: 500 },
    completed: { type: Boolean, default: false },
    pinned: { type: Boolean, default: false },
    remindOn: { type: String, default: null },
  },
  { timestamps: true }
);

NoteSchema.index({ ownerId: 1, createdAt: -1 });
NoteSchema.index({ ownerId: 1, customerId: 1, createdAt: -1 });

const cachedNoteModel = models.Note as Model<INote> | undefined;
if (cachedNoteModel && !cachedNoteModel.schema.path('customerId')) delete models.Note;

const Note: Model<INote> = (models.Note as Model<INote> | undefined) || model<INote>('Note', NoteSchema);

export default Note;
