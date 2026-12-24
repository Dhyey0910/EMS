package com.ems.employee.dto.attendance;

import jakarta.validation.constraints.AssertTrue;
import com.ems.employee.entity.AttendanceStatus;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;

public class AttendanceRequestDTO {

    @NotNull
    private LocalDate date;

    private LocalTime checkIn;

    private LocalTime checkOut;

    @NotNull
    private AttendanceStatus status;

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public LocalTime getCheckIn() {
        return checkIn;
    }

    public void setCheckIn(LocalTime checkIn) {
        this.checkIn = checkIn;
    }

    public LocalTime getCheckOut() {
        return checkOut;
    }

    public void setCheckOut(LocalTime checkOut) {
        this.checkOut = checkOut;
    }

    public AttendanceStatus getStatus() {
        return status;
    }

    public void setStatus(AttendanceStatus status) {
        this.status = status;
    }

    @jakarta.validation.constraints.NotNull
    private Integer employeeId;

    public Integer getEmployeeId() {
        return employeeId;
    }

    public void setEmployeeId(Integer employeeId) {
        this.employeeId = employeeId;
    }

    @AssertTrue(message = "Check out must be after check in")
    public boolean isTimeOrderValid() {
        return checkIn == null || checkOut == null || checkOut.isAfter(checkIn);
    }
}
