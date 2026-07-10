import Workspace from '../models/Workspace';
import Conversation from '../models/Conversation';
import Task from '../models/Task';
import Event from '../models/Event';
import Attachment from '../models/Attachment';

export async function getWorkspaceMembership(workspaceId: string, userId: string) {
  return Workspace.findOne({ _id: workspaceId, 'members.user': userId });
}

export async function isWorkspaceMember(workspaceId: string, userId: string): Promise<boolean> {
  const ws = await getWorkspaceMembership(workspaceId, userId);
  return !!ws;
}

export async function isConversationParticipant(conversationId: string, userId: string): Promise<boolean> {
  const conv = await Conversation.findOne({ _id: conversationId, participants: userId });
  return !!conv;
}

export async function canAccessTask(taskId: string, userId: string): Promise<boolean> {
  const task = await Task.findById(taskId);
  if (!task) return false;
  return isWorkspaceMember(task.workspace.toString(), userId);
}

export async function canAccessEvent(eventId: string, userId: string): Promise<boolean> {
  const event = await Event.findById(eventId);
  if (!event) return false;
  return isWorkspaceMember(event.workspace.toString(), userId);
}

export async function canAccessAttachment(attachmentId: string, userId: string): Promise<boolean> {
  const attachment = await Attachment.findById(attachmentId);
  if (!attachment) return false;
  return isWorkspaceMember(attachment.workspace.toString(), userId);
}
