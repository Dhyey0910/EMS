package com.ems.employee.repository;

import com.ems.employee.entity.Attendance;
import com.ems.employee.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance,Integer> {


    java.util.List<Attendance> findByEmployee_Id(int employeeId);
    boolean existsByEmployee_Id(int employeeId);
}
