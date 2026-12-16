import type { Employee, Task } from "./types";

/**
 * Who can do what (proposal §01 and §10).
 *  - Super Admin (CEO, CEO's Office): organisation-wide visibility, assign to anyone, approve, change deadlines, history.
 *  - Core / Department Head / Team Lead: assign and track work for their own reporting line.
 *  - Task Assignee: own tasks.
 *  - tech_admin flag (IT Head): manage people and platform, WITHOUT business approval authority.
 */
type Me = Pick<Employee, "id" | "role" | "tech_admin">;

export const isSuper = (me: Me) => me.role === "super_admin";
export const canAssign = (me: Me) => me.role !== "member";
export const canManagePeople = (me: Me) => isSuper(me) || me.tech_admin;
export const canSeeOrg = (me: Me) => isSuper(me);
export const canCreateMeeting = (me: Me) => me.role !== "member";

export const isOwner = (t: Task, me: Me) => t.assignee_id === me.id;
export const canApprove = (t: Task, me: Me) => t.reviewer_id === me.id || isSuper(me);
/** Assignees can never change deadlines themselves; they request an extension. */
export const canChangeDeadline = (_t: Task, me: Me) => isSuper(me);
export const canCancel = (t: Task, me: Me) => isSuper(me) || t.assigned_by === me.id;
export const canComment = (t: Task, me: Me) =>
  isSuper(me) || t.assignee_id === me.id || t.assigned_by === me.id || t.reviewer_id === me.id || t.collaborators.includes(me.id);
