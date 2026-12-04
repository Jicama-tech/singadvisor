import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TodoDocument = HydratedDocument<Todo>;

/** One item on a signed-in member's homepage to-do list. Owned by the Google
 * account (`sub`) that created it — nothing else identifies the owner. */
@Schema({ collection: 'todos', timestamps: true })
export class Todo {
  @Prop({ type: String, required: true, index: true })
  ownerSub!: string;

  @Prop({ type: String, required: true })
  title!: string;

  /** Optional in-site path ("/events/some-slug") the item resumes at. */
  @Prop({ type: String, default: '' })
  href!: string;

  @Prop({ type: Boolean, default: false })
  done!: boolean;

  createdAt?: Date;
}

export const TodoSchema = SchemaFactory.createForClass(Todo);
TodoSchema.index({ ownerSub: 1, createdAt: -1 });
