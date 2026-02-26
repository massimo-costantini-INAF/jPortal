# jPortal

jPortal is a web-based platform developed within the PNRR project  
**Spoke 3 – Work Package 4**.

The system provides a unified interface for data access, query execution,
and integration with distributed data services.

---

## Project Structure

- `frontend/` – Vue.js single-page application
- `backend/` – Spring Boot application (UI and authentication layer)
- `backend/tap/` – Node.js TAP service
- `backend/rucio/` – Flask microservice for Rucio integration
- Shell scripts – Build and service orchestration utilities

---

## Main Components

- **Spring Boot** – Application backend and authentication layer
- **Vue.js** – Web user interface
- **Node.js (TAP)** – Table Access Protocol service and query execution
- **Flask (Rucio)** – File replica resolution service
- **PostgreSQL** – Data storage
- **Redis** – Temporary cache for datalink operations

---

## Build and Execution

Installation and startup are managed through the provided shell scripts:

- `jInstall.sh` – Installs dependencies
- `jPortal.sh` – Builds and starts the main application
- `jTAP.sh` – Starts the TAP service
- `jRucio.sh` – Starts the Rucio service
- `jAll.sh` – Starts all services

---

## License

This project is provided without warranty.  
© IA2 – INAF – OATs
