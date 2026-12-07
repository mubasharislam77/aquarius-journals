import { articleThread } from "@/lib/workflow-data";
import { DiscussionPanel } from "@/components/activity/DiscussionPanel";

export async function ArticleDiscussion({ articleId }: { articleId: string }) {
  const { user, journal, article, members, comments, activity } = await articleThread(articleId);
  return (
    <DiscussionPanel
      articleId={articleId}
      status={article.status}
      assigneeId={article.assigneeId}
      dueDate={article.dueDate}
      role={journal.role}
      selfId={user.id}
      members={members}
      comments={comments}
      activity={activity}
    />
  );
}
