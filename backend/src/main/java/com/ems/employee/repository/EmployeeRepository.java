package com.ems.employee.repository;

import com.ems.employee.entity.Employee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee,Integer> {
    Optional<Employee> findByEmail(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndIdNot(String email, int id);
    java.util.List<Employee> findByManager_Id(int managerId);
    java.util.List<Employee> findByDepartment_Id(int departmentId);
}
