package com.ems.employee.service;

import com.ems.employee.entity.LeaveStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import com.ems.employee.entity.Role;
import com.ems.employee.security.CurrentUser;
import com.ems.employee.dto.leave.LeaveRequestRequestDTO;
import com.ems.employee.dto.leave.LeaveRequestResponseDTO;
import com.ems.employee.entity.Employee;
import com.ems.employee.entity.LeaveRequest;
import com.ems.employee.exception.ResourceNotFoundException;
import com.ems.employee.repository.EmployeeRepository;
import com.ems.employee.repository.LeaveRequestRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class LeaveRequestService {

    private LeaveRequestRepository leaveRequestRepository;
    private EmployeeRepository employeeRepository;
    private CurrentUser currentUser;

    public LeaveRequestService(LeaveRequestRepository leaveRequestRepository,
                               EmployeeRepository employeeRepository,
                             CurrentUser currentUser) {
        this.currentUser = currentUser;
        this.leaveRequestRepository = leaveRequestRepository;
        this.employeeRepository = employeeRepository;
    }

    public List<LeaveRequestResponseDTO> getAllLeaveRequests() {

        Employee me = currentUser.get();
        List<LeaveRequest> leaveRequests = me.getRole() == Role.EMPLOYEE
                ? leaveRequestRepository.findByEmployee_Id(me.getId())
                : leaveRequestRepository.findAll();

        List<LeaveRequestResponseDTO> dtos = new ArrayList<>();

        for (LeaveRequest leaveRequest : leaveRequests) {
            dtos.add(convertToDTO(leaveRequest));
        }

        return dtos;
    }

    public LeaveRequestResponseDTO createLeaveRequest(
            LeaveRequestRequestDTO requestDTO) {

        LeaveRequest leaveRequest = new LeaveRequest();

        leaveRequest.setStartDate(requestDTO.getStartDate());
        leaveRequest.setEndDate(requestDTO.getEndDate());
        Employee me = currentUser.get();
        Employee owner = me;
        LeaveStatus status = LeaveStatus.PENDING;
        if (me.getRole() != Role.EMPLOYEE) {
            if (requestDTO.getEmployeeId() != null) {
                owner = findEmployee(requestDTO.getEmployeeId());
            }
            if (requestDTO.getStatus() != null) {
                status = requestDTO.getStatus();
            }
        }
        blockSelfApproval(owner, status);
        leaveRequest.setEmployee(owner);
        leaveRequest.setStatus(status);
        leaveRequest.setReason(requestDTO.getReason());

        LeaveRequest savedLeaveRequest =
                leaveRequestRepository.save(leaveRequest);

        return convertToDTO(savedLeaveRequest);
    }

    public LeaveRequestResponseDTO getLeaveRequestById(int id) {

        LeaveRequest leaveRequest = leaveRequestRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Leave request not found"));

        Employee me = currentUser.get();
        if (me.getRole() == Role.EMPLOYEE
                && (leaveRequest.getEmployee() == null || leaveRequest.getEmployee().getId() != me.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view your own records");
        }

        return convertToDTO(leaveRequest);
    }

    public LeaveRequestResponseDTO updateLeaveRequest(
            int id,
            LeaveRequestRequestDTO requestDTO) {

        LeaveRequest existingLeaveRequest =
                leaveRequestRepository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException("Leave request not found"));

        Employee owner = requestDTO.getEmployeeId() != null
                ? findEmployee(requestDTO.getEmployeeId())
                : existingLeaveRequest.getEmployee();
        LeaveStatus status = requestDTO.getStatus() != null
                ? requestDTO.getStatus()
                : existingLeaveRequest.getStatus();
        blockSelfApproval(existingLeaveRequest.getEmployee(), status);
        blockSelfApproval(owner, status);
        existingLeaveRequest.setEmployee(owner);

        existingLeaveRequest.setStartDate(requestDTO.getStartDate());
        existingLeaveRequest.setEndDate(requestDTO.getEndDate());
        existingLeaveRequest.setStatus(status);
        existingLeaveRequest.setReason(requestDTO.getReason());

        LeaveRequest updatedLeaveRequest =
                leaveRequestRepository.save(existingLeaveRequest);

        return convertToDTO(updatedLeaveRequest);
    }

    public void deleteLeaveRequestById(int id) {

        leaveRequestRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Leave request not found"));

        leaveRequestRepository.deleteById(id);
    }

    public LeaveRequestResponseDTO assignEmployee(
            int leaveRequestId,
            int employeeId) {

        LeaveRequest leaveRequest =
                leaveRequestRepository.findById(leaveRequestId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException("Leave request not found"));

        Employee employee =
                employeeRepository.findById(employeeId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException("Employee not found"));

        blockSelfApproval(employee, leaveRequest.getStatus());
        leaveRequest.setEmployee(employee);

        LeaveRequest updatedLeaveRequest =
                leaveRequestRepository.save(leaveRequest);

        return convertToDTO(updatedLeaveRequest);
    }

    public LeaveRequestResponseDTO convertToDTO(
            LeaveRequest leaveRequest) {

        LeaveRequestResponseDTO dto = new LeaveRequestResponseDTO();

        dto.setId(leaveRequest.getId());
        if (leaveRequest.getEmployee() != null) {
            dto.setEmployeeId(leaveRequest.getEmployee().getId());
            dto.setEmployeeName(leaveRequest.getEmployee().getName());
        }
        dto.setStartDate(leaveRequest.getStartDate());
        dto.setEndDate(leaveRequest.getEndDate());
        dto.setStatus(leaveRequest.getStatus());
        dto.setReason(leaveRequest.getReason());

        return dto;
    }

    private Employee findEmployee(int id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));
    }

    // Only an admin may approve or reject their own leave
    private void blockSelfApproval(Employee owner, LeaveStatus status) {
        Employee me = currentUser.get();
        if (owner != null && owner.getId() == me.getId() && me.getRole() != Role.ADMIN
                && status != LeaveStatus.PENDING && status != LeaveStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot approve or reject your own leave");
        }
    }
}
