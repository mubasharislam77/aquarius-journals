import "server-only";
import mongoose from "mongoose";
import { connectDb } from "@/lib/db";

async function bucket() {
  await connectDb();
  const db = mongoose.connection.db;
  if (!db) throw new Error("Database is not connected");
  return new mongoose.mongo.GridFSBucket(db, { bucketName: "files" });
}

export async function putFile(name: string, contentType: string, data: Buffer) {
  const b = await bucket();
  return new Promise<mongoose.Types.ObjectId>((resolve, reject) => {
    const upload = b.openUploadStream(name, { metadata: { contentType } });
    upload.once("error", reject);
    upload.once("finish", () => resolve(upload.id as mongoose.Types.ObjectId));
    upload.end(data);
  });
}

export async function readFileBuffer(id: mongoose.Types.ObjectId | string) {
  const b = await bucket();
  const chunks: Buffer[] = [];
  for await (const chunk of b.openDownloadStream(new mongoose.Types.ObjectId(String(id)))) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

export async function fileStream(id: mongoose.Types.ObjectId | string): Promise<ReadableStream<Uint8Array>> {
  const b = await bucket();
  const stream = b.openDownloadStream(new mongoose.Types.ObjectId(String(id)));
  return new ReadableStream({
    start(controller) {
      stream.on("data", (chunk: Buffer) => controller.enqueue(new Uint8Array(chunk)));
      stream.once("end", () => controller.close());
      stream.once("error", (e) => controller.error(e));
    },
    cancel() {
      stream.destroy();
    },
  });
}

export async function deleteFile(id: mongoose.Types.ObjectId | string) {
  const b = await bucket();
  await b.delete(new mongoose.Types.ObjectId(String(id))).catch(() => undefined);
}
