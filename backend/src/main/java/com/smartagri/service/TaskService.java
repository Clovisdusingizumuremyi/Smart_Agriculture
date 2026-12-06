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

/**
 * Farm task management inside the farmer's account. Tasks are assigned to people working on the farm
 * (farm staff records or a typed-in name/contact) - they do not need platform accounts.
 */
@Service
public class TaskService {
    private final TaskRepository tasks;
    private final FarmRepository farms;
    private final FieldRepository fields;
    private final FarmWorkerRepository farmWorkers;
    private final AccessService access;

    public TaskService(TaskRepository tasks, FarmRepository farms, FieldRepository fields,
                       FarmWorkerRepository farmWorkers, AccessService access) {
        this.tasks = tasks;
        this.farms = farms;
        this.fields = fields;
        this.farmWorkers = farmWorkers;
        this.access = access;
    }

    public List<Task> list() {
        return access.scoped(tasks::findAllByOrderByCreatedAtDesc, tasks::findByFarmIdInOrderByCreatedAtDesc);
    }

    @Transactional
    public Task create(TaskRequest req) {
        Task t = new Task();
        t.setCreatedBy(access.currentUser());
        apply(t, req);
        return tasks.save(t);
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

    /** Progress updates are recorded by the farmer (e.g. after the worker reports back). */
    @Transactional
    public Task updateStatus(Long id, TaskStatusRequest req) {
        Task t = get(id);
        access.requireManage(t.getFarm());
        t.setStatus(req.status());
        if (req.notes() != null) t.setCompletionNotes(req.notes());
        t.setCompletedAt(req.status() == TaskStatus.DONE ? LocalDateTime.now() : null);
        return t;
    }

    private Task get(Long id) { return tasks.findById(id).orElseThrow(() -> ApiException.notFound("Task")); }

    private void apply(Task t, TaskRequest req) {
        Farm farm = farms.findById(req.farmId()).orElseThrow(() -> ApiException.notFound("Farm"));
        access.requireManage(farm);
        Field field = null;
        if (req.fieldId() != null) {
            field = fields.findById(req.fieldId()).orElseThrow(() -> ApiException.notFound("Field"));
            if (!field.getFarm().getId().equals(farm.getId())) throw ApiException.badRequest("Field does not belong to this farm");
        }
        FarmWorker worker = null;
        String name = req.assigneeName();
        String phone = req.assigneePhone();
        if (req.workerId() != null) {
            worker = farmWorkers.findById(req.workerId()).orElseThrow(() -> ApiException.notFound("Worker"));
            if (!worker.getFarm().getId().equals(farm.getId())) throw ApiException.badRequest("This worker is not on the selected farm");
            name = worker.getFullName();
            if (phone == null || phone.isBlank()) phone = worker.getPhone();
        }
        if (name == null || name.isBlank()) throw ApiException.badRequest("Choose a worker or enter the name of the person doing the task");
        t.setFarm(farm);
        t.setField(field);
        t.setWorker(worker);
        t.setAssigneeName(name.trim());
        t.setAssigneePhone(phone);
        t.setTitle(req.title().trim());
        t.setDescription(req.description());
        t.setDueDate(req.dueDate());
        t.setPriority(req.priority() == null ? TaskPriority.MEDIUM : req.priority());
    }
}
