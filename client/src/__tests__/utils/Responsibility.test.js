import {expect, test} from "vitest";
import {authorities} from "../../utils/Permissions.js";
import {groupMembershipsByResponsibility, summarizeOpenTasks} from "../../utils/Responsibility.js";

test("groupMembershipsByResponsibility groups and sorts people", () => {
    const grouped = groupMembershipsByResponsibility([
        {
            id: 1,
            authority: authorities.GUEST,
            user: {id: 10, name: "Zed", email: "zed@example.org"},
            applicationMemberships: [{applicationName: "Wiki"}, {applicationName: "Mail"}],
        },
        {
            id: 2,
            authority: authorities.ADMIN,
            user: {id: 11, name: "Ada", email: "ada@example.org"},
            applicationMemberships: [],
        },
        {
            id: 3,
            authority: authorities.MEMBER,
            user: {id: 12, name: "Bob", email: "bob@example.org"},
        },
        {
            id: 4,
            authority: authorities.ADMIN,
            user: {id: 13, name: "Bea", email: "bea@example.org"},
        },
    ]);

    expect(grouped.ADMIN.map(p => p.name)).toEqual(["Ada", "Bea"]);
    expect(grouped.MEMBER.map(p => p.name)).toEqual(["Bob"]);
    expect(grouped.GUEST[0].applicationNames).toEqual(["Mail", "Wiki"]);
});

test("groupMembershipsByResponsibility ignores unknown authorities", () => {
    const grouped = groupMembershipsByResponsibility([
        {id: 1, authority: "NOPE", user: {id: 1, name: "X"}},
    ]);
    expect(grouped.ADMIN).toEqual([]);
    expect(grouped.MEMBER).toEqual([]);
    expect(grouped.GUEST).toEqual([]);
});

test("summarizeOpenTasks counts by type", () => {
    expect(summarizeOpenTasks([
        {type: "JOIN_REQUEST"},
        {type: "CHANGE_REQUEST"},
        {type: "JOIN_REQUEST"},
        {type: "OTHER"},
    ])).toEqual({total: 4, JOIN_REQUEST: 2, CHANGE_REQUEST: 1});
});
