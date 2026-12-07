import "server-only";
import { Schema } from "mongoose";
import { model } from "@/lib/models";

const commentSchema = new Schema(
  {
    articleId: { type: Schema.Types.ObjectId, ref: "Article", required: true, index: true },
    journalId: { type: Schema.Types.ObjectId, ref: "Journal", required: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, maxlength: 4000 },
    mentions: { type: [Schema.Types.ObjectId], default: [] },
  },
  { timestamps: true },
);

export const Comment = model("Comment", commentSchema);
