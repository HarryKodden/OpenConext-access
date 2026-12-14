import "./ResponsibilityHierarchy.scss";
import React, {useEffect, useMemo, useState} from "react";
import {Link} from "react-router";
import {Badge, Button, Spinner} from "@surfnet/curve-react";
import {ArrowRightIcon} from "@phosphor-icons/react";
import I18n from "../locale/I18n";
import {auditLogTasks, organizationUsersById} from "../api/index.js";
import {authorities, isOrganizationAdmin} from "../utils/Permissions.js";
import {
    groupMembershipsByResponsibility,
    responsibilityRoles,
    summarizeOpenTasks
} from "../utils/Responsibility.js";
import {isEmpty} from "../utils/Utils.js";
import {useAppStore} from "../stores/AppStore.js";
import {useShallow} from "zustand/react/shallow";

const ResponsibilityHierarchy = ({organizationId}) => {
    const {user} = useAppStore(useShallow(state => ({user: state.user})));

    const [loading, setLoading] = useState(true);
    const [memberships, setMemberships] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [tasksLoaded, setTasksLoaded] = useState(false);

    const isAdmin = user.superUser || isOrganizationAdmin(user, {id: Number(organizationId)});

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        organizationUsersById(organizationId)
            .then(res => {
                if (!cancelled) {
                    setMemberships(res.organizationMemberships || []);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setMemberships([]);
                    setLoading(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [organizationId]);

    useEffect(() => {
        if (!isAdmin) {
            setTasks([]);
            setTasksLoaded(true);
            return;
        }
        let cancelled = false;
        setTasksLoaded(false);
        auditLogTasks(organizationId)
            .then(res => {
                if (!cancelled) {
                    setTasks(res || []);
                    setTasksLoaded(true);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setTasks([]);
                    setTasksLoaded(true);
                }
            });
    }, [organizationId, isAdmin]);

    const byRole = useMemo(() => groupMembershipsByResponsibility(memberships), [memberships]);
    const taskSummary = useMemo(() => summarizeOpenTasks(tasks), [tasks]);

    if (loading) {
        return <div className="responsibility-hierarchy loading"><Spinner className="size-6"/></div>;
    }

    return (
        <section className="responsibility-hierarchy">
            <div className="responsibility-header">
                <h3 className="text-[length:var(--text-xl-font-size)]">{I18n.t("myOrganization.responsibilities.title")}</h3>
                <p>{I18n.t("myOrganization.responsibilities.info")}</p>
            </div>
            <ol className="role-tree">
                {responsibilityRoles.map((role, depth) => {
                    const people = byRole[role] || [];
                    const showTasks = role === authorities.ADMIN && isAdmin && tasksLoaded && taskSummary.total > 0;
                    const isLastRole = depth === responsibilityRoles.length - 1;
                    return (
                        <li
                            className={`role-band depth-${depth}${isLastRole ? " is-last" : ""}`}
                            key={role}
                            style={{"--depth": depth}}
                        >
                            <div className="role-heading">
                                <span className="tree-dot" aria-hidden="true"/>
                                <span className="role-title">{I18n.t(`myOrganization.responsibilities.roles.${role}`)}</span>
                                <Badge variant="outline">{people.length}</Badge>
                                {showTasks &&
                                    <Badge variant="success">
                                        {I18n.t("myOrganization.responsibilities.openTasksCount", {count: taskSummary.total})}
                                    </Badge>}
                                <span className="spacer"/>
                                {role === authorities.ADMIN &&
                                    <Button variant="link" size="sm" nativeButton={false} render={
                                        <Link to={`/users/${organizationId}/team`}>
                                            {I18n.t("myOrganization.responsibilities.manageTeam")}
                                            <ArrowRightIcon/>
                                        </Link>
                                    }/>}
                            </div>
                            <p className="role-description">{I18n.t(`myOrganization.responsibilities.roles.${role}Rights`)}</p>
                            {isEmpty(people) && !showTasks ?
                                <p className="zero-state">{I18n.t("myOrganization.responsibilities.noPeople")}</p> :
                                <div className="role-leaves">
                                    {isEmpty(people) ?
                                        <p className="zero-state">{I18n.t("myOrganization.responsibilities.noPeople")}</p> :
                                        <ul className="people">
                                            {people.map((person, personIndex) => {
                                                const isLastPerson = personIndex === people.length - 1 && !showTasks;
                                                return (
                                                    <li
                                                        className={`person${isLastPerson ? " is-last" : ""}`}
                                                        key={person.id || person.userId}
                                                    >
                                                        <span className="name">{person.name}</span>
                                                        {!isEmpty(person.email) &&
                                                            <span className="email">{person.email}</span>}
                                                        {!isEmpty(person.applicationNames) &&
                                                            <ul className="apps">
                                                                {person.applicationNames.map((appName, appIndex) =>
                                                                    <li
                                                                        className={appIndex === person.applicationNames.length - 1 ? "is-last" : ""}
                                                                        key={appName}
                                                                    >
                                                                        {appName}
                                                                    </li>)}
                                                            </ul>}
                                                    </li>
                                                );
                                            })}
                                        </ul>}
                                    {showTasks &&
                                        <div className="open-tasks-actions person is-last">
                                            {taskSummary.JOIN_REQUEST > 0 &&
                                                <Button variant="outline" size="sm" nativeButton={false} render={
                                                    <Link to={`/users/${organizationId}/joins`}>
                                                        {I18n.t("myOrganization.responsibilities.reviewJoinRequests",
                                                            {count: taskSummary.JOIN_REQUEST})}
                                                        <ArrowRightIcon/>
                                                    </Link>
                                                }/>}
                                            {taskSummary.CHANGE_REQUEST > 0 &&
                                                <Button variant="outline" size="sm" nativeButton={false} render={
                                                    <Link to="/home">
                                                        {I18n.t("myOrganization.responsibilities.reviewChangeRequests",
                                                            {count: taskSummary.CHANGE_REQUEST})}
                                                        <ArrowRightIcon/>
                                                    </Link>
                                                }/>}
                                        </div>}
                                </div>}
                        </li>
                    );
                })}
            </ol>
        </section>
    );
};

export default ResponsibilityHierarchy;
