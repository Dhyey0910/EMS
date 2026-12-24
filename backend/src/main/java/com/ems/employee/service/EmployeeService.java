package com.ems.employee.service;

import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import com.ems.employee.entity.Role;
import com.ems.employee.security.CurrentUser;
import com.ems.employee.repository.AttendanceRepository;
import com.ems.employee.repository.LeaveRequestRepository;
import com.ems.employee.dto.employee.EmployeeRequestDTO;
import com.ems.employee.dto.employee.EmployeeResponseDTO;
import com.ems.employee.entity.Department;
import com.ems.employee.entity.Employee;
import com.ems.employee.exception.ResourceNotFoundException;
import com.ems.employee.repository.DepartmentRepository;
import com.ems.employee.repository.EmployeeRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class EmployeeService {

    private EmployeeRepository employeeRepository;
    private DepartmentRepository departmentRepository;
    private PasswordEncoder passwordEncoder;
    private CurrentUser currentUser;
    private AttendanceRepository attendanceRepository;
    private LeaveRequestRepository leaveRequestRepository;

    EmployeeService(EmployeeRepository employeeRepository,
                    DepartmentRepository departmentRepository,
                    PasswordEncoder passwordEncoder,
                    CurrentUser currentUser,
                    AttendanceRepository attendanceRepository,
                    LeaveRequestRepository leaveRequestRepository) {
        this.currentUser = currentUser;
        this.attendanceRepository = attendanceRepository;
        this.leaveRequestRepository = leaveRequestRepository;

        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public EmployeeResponseDTO createEmployee(EmployeeRequestDTO employeeRequestDTO) {

        protectAdmin(employeeRequestDTO.getRole());
        if (employeeRequestDTO.getPassword() == null || employeeRequestDTO.getPassword().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password is required");
        }
        if (employeeRepository.existsByEmailIgnoreCase(employeeRequestDTO.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already in use");
        }

        Employee employee = new Employee();

        employee.setName(employeeRequestDTO.getName());
        employee.setSalary(employeeRequestDTO.getSalary());
        employee.setRole(employeeRequestDTO.getRole());
        employee.setJoiningDate(employeeRequestDTO.getJoiningDate());
        employee.setPhoneNumber(employeeRequestDTO.getPhoneNumber());
        employee.setEmail(employeeRequestDTO.getEmail());
        employee.setPassword(passwordEncoder.encode(employeeRequestDTO.getPassword()));

        Employee savedEmployee = employeeRepository.save(employee);

        return convertToDTO(savedEmployee);
    }

    public EmployeeResponseDTO getEmployeeById(int id) {

        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));

        return convertToDTO(employee);
    }

    public EmployeeResponseDTO updateEmployee(
            int id,
            EmployeeRequestDTO employeeRequestDTO) {

        Employee existingEmployee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));

        protectAdmin(existingEmployee.getRole());
        protectAdmin(employeeRequestDTO.getRole());
        if (currentUser.get().getId() == id && existingEmployee.getRole() != employeeRequestDTO.getRole()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot change your own role");
        }
        if (employeeRepository.existsByEmailIgnoreCaseAndIdNot(employeeRequestDTO.getEmail(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already in use");
        }

        existingEmployee.setName(employeeRequestDTO.getName());
        existingEmployee.setSalary(employeeRequestDTO.getSalary());
        existingEmployee.setRole(employeeRequestDTO.getRole());
        existingEmployee.setJoiningDate(employeeRequestDTO.getJoiningDate());
        existingEmployee.setPhoneNumber(employeeRequestDTO.getPhoneNumber());
        existingEmployee.setEmail(employeeRequestDTO.getEmail());
        if (employeeRequestDTO.getPassword() != null && !employeeRequestDTO.getPassword().isBlank()) {
            existingEmployee.setPassword(passwordEncoder.encode(employeeRequestDTO.getPassword()));
        }

        Employee updatedEmployee = employeeRepository.save(existingEmployee);

        return convertToDTO(updatedEmployee);
    }

    @Transactional
    public void deleteEmployeeById(int id) {

        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));

        if (currentUser.get().getId() == id) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot delete yourself");
        }
        if (attendanceRepository.existsByEmployee_Id(id) || leaveRequestRepository.existsByEmployee_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Delete this employee's attendance and leave records first");
        }
        for (Employee report : employeeRepository.findByManager_Id(id)) {
            report.setManager(null);
        }

        employeeRepository.delete(employee);
    }

    public EmployeeResponseDTO assignDepartment(int employeeId, int departmentId) {

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found"));

        protectAdmin(employee.getRole());
        employee.setDepartment(department);

        Employee updatedEmployee = employeeRepository.save(employee);

        return convertToDTO(updatedEmployee);
    }

    public EmployeeResponseDTO assignManager(int employeeId, int managerId) {

        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new ResourceNotFoundException("Employee not found"));

        Employee manager = employeeRepository.findById(managerId)
                .orElseThrow(() -> new ResourceNotFoundException("Manager not found"));

        protectAdmin(employee.getRole());
        java.util.Set<Integer> seen = new java.util.HashSet<>();
        for (Employee m = manager; m != null && seen.add(m.getId()); m = m.getManager()) {
            if (m.getId() == employeeId) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "This would make an employee their own manager");
            }
        }
        employee.setManager(manager);

        Employee updatedEmployee = employeeRepository.save(employee);

        return convertToDTO(updatedEmployee);
    }

    public EmployeeResponseDTO convertToDTO(Employee employee) {

        EmployeeResponseDTO dto = new EmployeeResponseDTO();

        dto.setId(employee.getId());
        dto.setName(employee.getName());
        Employee me = currentUser.get();
        boolean full = me.getRole() == Role.ADMIN || me.getRole() == Role.HR || me.getId() == employee.getId();
        if (full) {
            dto.setSalary(employee.getSalary());
        }
        dto.setRole(employee.getRole());
        dto.setJoiningDate(employee.getJoiningDate());
        if (full) {
            dto.setPhoneNumber(employee.getPhoneNumber());
        }
        dto.setEmail(employee.getEmail());

        return dto;
    }

    public List<EmployeeResponseDTO> getAllEmployeeDTOs() {

        List<Employee> employees = employeeRepository.findAll();

        List<EmployeeResponseDTO> dtos = new ArrayList<>();

        for (Employee employee : employees) {
            dtos.add(convertToDTO(employee));
        }

        return dtos;
    }

    private void protectAdmin(Role targetRole) {
        if (targetRole == Role.ADMIN && !currentUser.is(Role.ADMIN)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only an admin can manage admin accounts");
        }
    }
}
