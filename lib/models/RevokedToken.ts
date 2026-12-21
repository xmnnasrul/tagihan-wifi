import { Document, Model, model, models, Schema } from 'mongoose';

export interface IRevokedToken extends Document {
  tokenHash: string;
  expiresAt: Date;
}

const RevokedTokenSchema = new Schema<IRevokedToken>({
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true },
});

RevokedTokenSchema.index({ tokenHash: 1 }, { unique: true });
RevokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const RevokedToken = (models.RevokedToken as Model<IRevokedToken> | undefined)
  || model<IRevokedToken>('RevokedToken', RevokedTokenSchema);

export default RevokedToken;
