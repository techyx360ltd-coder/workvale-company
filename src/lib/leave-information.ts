import {
  createDirectConversation,
  listConversations,
  listOrgUsers,
  sendConversationMessage,
  type ApiOrgUser,
} from "@/lib/api";
import type { LeaveRequest } from "@/lib/demo-leave";

export function defaultLeaveInformationMessage(request: LeaveRequest) {
  const firstName = request.employeeName.trim().split(/\s+/)[0] ?? "there";
  return `Hi ${firstName},

Regarding your leave request ${request.reference} (${request.leaveType}, ${request.startLabel} – ${request.endLabel}):

Please share the following so we can continue processing:

• 

Thank you.`;
}

function fullName(user: ApiOrgUser) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
}

export function resolveOrgUserForEmployeeName(
  employeeName: string,
  users: ApiOrgUser[],
): ApiOrgUser | null {
  const target = employeeName.trim().toLowerCase();
  if (!target) return null;

  const orgUsers = users.filter((user) => !user.isPlatformUser);
  const exact = orgUsers.find(
    (user) => fullName(user).toLowerCase() === target,
  );
  if (exact) return exact;

  const targetParts = target.split(/\s+/).filter(Boolean);
  if (targetParts.length >= 2) {
    const loose = orgUsers.find((user) => {
      const name = fullName(user).toLowerCase();
      return (
        name.includes(targetParts[0]) &&
        name.includes(targetParts[targetParts.length - 1])
      );
    });
    if (loose) return loose;
  }

  return null;
}

export async function sendDirectCompanyMessage(
  otherUserId: string,
  body: string,
): Promise<string> {
  const inbox = await listConversations();
  const existing = inbox.items.find(
    (item) =>
      item.kind === "direct" &&
      item.participantUserIds.includes(otherUserId),
  );

  if (existing) {
    await sendConversationMessage(existing.id, body);
    return existing.id;
  }

  const detail = await createDirectConversation(otherUserId);
  await sendConversationMessage(detail.id, body);
  return detail.id;
}

export async function sendLeaveInformationRequest(
  request: LeaveRequest,
  message: string,
): Promise<{ conversationId: string; recipientName: string }> {
  if (request.employeeUserId) {
    const users = await listOrgUsers();
    const recipient = users.find((user) => user.id === request.employeeUserId);
    if (recipient?.status === "disabled") {
      throw new Error(
        `${fullName(recipient) || recipient.email} cannot receive messages right now.`,
      );
    }
    if (recipient?.status === "invited") {
      throw new Error(
        `${fullName(recipient) || recipient.email} has not accepted their invite yet.`,
      );
    }
    const conversationId = await sendDirectCompanyMessage(
      request.employeeUserId,
      message,
    );
    return {
      conversationId,
      recipientName: recipient
        ? fullName(recipient) || recipient.email
        : request.employeeName,
    };
  }

  const users = await listOrgUsers();
  const recipient = resolveOrgUserForEmployeeName(request.employeeName, users);
  if (!recipient) {
    throw new Error(
      `No company user account matches ${request.employeeName}. Link the employee to a user or message them from Messages.`,
    );
  }

  if (recipient.status === "disabled") {
    throw new Error(
      `${fullName(recipient) || recipient.email} cannot receive messages right now.`,
    );
  }

  if (recipient.status === "invited") {
    throw new Error(
      `${fullName(recipient) || recipient.email} has not accepted their invite yet.`,
    );
  }

  const conversationId = await sendDirectCompanyMessage(recipient.id, message);
  return {
    conversationId,
    recipientName: fullName(recipient) || recipient.email,
  };
}

export function formatInfoRequestTimestamp() {
  const now = new Date();
  return {
    sentAt: now.toISOString(),
    sentAtLabel: now.toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}