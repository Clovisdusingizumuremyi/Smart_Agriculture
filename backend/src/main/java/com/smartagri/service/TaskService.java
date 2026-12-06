package com.smartagri.service;

import com.smartagri.dto.Requests.*;
import com.smartagri.exception.ApiException;
import com.smartagri.model.*;
import com.smartagri.model.Enums.*;
import com.smartagri.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
public class TaskService {
    private final TaskRepository tasks;
    private final FarmRepository farms;
    private final FieldRepository fields;
    private final UserRepository users;
    private final FarmWorkerRepository farmWorkers;
    private final AccessService access;
    private final NotificationService notifications;

    public TaskService(TaskRepository tasks, FarmRepository farms, FieldRepository fields, UserRepository users,
                       FarmWorkerRepository farmWorkers, AccessService access, NotificationService notifications) {
        this.tasks = tasks;
        this.farms = farms;
        this.fields = fields;
        this.users = users;
        this.farmWorkers = farmWorkers;
        this.access = access;
        this.notifications = notifications;
    }

    public List<Task> list() {
        User me = access.currentUser();
        if (me.getRole() == Role.FARM_WORKER) return tasks.findByAssignedToIdOrderByCreatedAtDesc(me.getId());
        return access.scoped(tasks::findAllByOrderByCreatedAtDesc, tasks::findByFarmIdInOrderByCreatedAtDesc);
    }

    @Transactional
    public Task create(TaskRequest req) {
        Task t = new Task();
        t.setCreatedBy(access.currentUser());
        apply(t, req);
        tasks.save(t);
        notifications.notify(t.getAssignedTo(), NotificationType.TASK, "New task assigned",
                "\"" + t.getTitle() + "\" on " + t.getFarm().getName() + (t.getDueDate() != null ? ", due " + t.getDueDate() : ""), "/tasks");
        return t;
    }

    @Transactional
    public Task update(Long id, TaskRequest req) {
        Task t = get(id);
        access.requireManage(t.getFarm());
        apply(t, req);
        return t;
    }

    @Transactional
    public void delete(Long id) {
        Task t = get(id);
        access.requireManage(t.getFarm());
        tasks.delete(t);
    }

    /** Assignees update progress; managers/owners may also change status. */
    @Transactional
    public Task updateStatus(Long id, TaskStatusRequest req) {
        Task t = get(id);
        User me = access.currentUser();
        boolean assignee = Objects.equals(t.getAssignedTo().getId(), me.getId());
        if (!assignee) access.requireManage(t.getFarm());
        t.setStatus(req.status());
        if (req.notes() != null) t.setCompletionNotes(req.notes());
        if (req.status() == TaskStatus.DONE) {
            t.setCompletedAt(LocalDateTime.now());
            notifications.notify(t.getCreatedBy(), NotificationType.TASK, "Task completed",
                    me.getFullName() + " completed \"" + t.getTitle() + "\".", "/tasks");
        }
        return t;
    }

    private Task get(Long id) { return tasks.findById(id).orElseThrow(() -> ApiException.notFound("Task")); }

    private void apply(Task t, TaskRequest req) {
        Farm farm = farms.findById(req.farmId()).orElseThrow(() -> ApiException.notFound("Farm"));
        access.requireManage(farm);
        User assignee = users.findById(req.assignedToId()).orElseThrow(() -> ApiException.notFound("Assignee"));
        boolean validAssignee = (assignee.getRole() == Role.FARM_WORKER && farmWorkers.existsByFarmIdAndWorkerIdAndActiveTrue(farm.getId(), assignee.getId()))
                || (farm.getManager() != null && farm.getManager().getId().equals(assignee.getId()));
        if (!validAssignee) throw ApiException.badRequest("Tasks can only be assigned to the farm's workers or its manager");
        Field field = null;
        if (req.fieldId() != null) {
            field = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
            if (!field.getFarm().getId().equals(farm.getId())) throw ApiException.badRequest("Field does not belong to this farm");
        }
        t.setFarm(farm);
        t.setField(field);
        t.setAssignedTo(assignee);
        t.setTitle(req.title().trim());
        t.setDescription(req.description());
        t.setDueDate(req.dueDate());
        t.setPriority(req.priority() == null ? TaskPriority.MEDIUM : req.priority());
    }
}
