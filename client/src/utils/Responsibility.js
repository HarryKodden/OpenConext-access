import {authorities} from "./Permissions.js";
import {isEmpty} from "./Utils.js";

export const responsibilityRoles = [authorities.ADMIN, authorities.MEMBER, authorities.GUEST];

/**
 * Group organisation memberships into the Access responsibility hierarchy.
 * People are sorted by name; guests keep application names for context.
 */
export const groupMembershipsByResponsibility = (memberships = []) => {
    const byRole = Object.fromEntries(responsibilityRoles.map(role => [role, []]));

    (memberships || []).forEach(membership => {
        const role = membership?.authority;
        if (!byRole[role]) {
            return;
        }
        const user = membership.user || {};
        const applicationNames = (membership.applicationMemberships || [])
            .map(am => am.applicationName)
            .filter(name => !isEmpty(name))
            .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
        byRole[role].push({
            id: membership.id,
            userId: user.id,
            name: user.name || user.email || "",
            email: user.email || "",
            applicationNames,
        });
    });

    responsibilityRoles.forEach(role => {
        byRole[role].sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    });

    return byRole;
};

export const summarizeOpenTasks = (tasks = []) => {
    const summary = {total: 0, JOIN_REQUEST: 0, CHANGE_REQUEST: 0};
    (tasks || []).forEach(task => {
        summary.total += 1;
        if (summary[task.type] !== undefined) {
            summary[task.type] += 1;
        }
    });
    return summary;
};
