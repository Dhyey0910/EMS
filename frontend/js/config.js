// Change this if your Spring Boot app runs on a different host/port.
// Default matches Spring Boot's default port with no server.port set.
window.EMS_CONFIG = {
  API_BASE_URL: localStorage.getItem('ems_api_base') || 'http://localhost:8080',
};
