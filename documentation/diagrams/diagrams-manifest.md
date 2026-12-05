# DermAI Architecture & System Diagrams Manifest

This directory catalogs visual architecture diagrams, workflows, and state transitions for the DermAI tele-dermatology platform.

---

### 1. Catalog of Architectural Diagrams

1. **High-Level System Architecture Diagram**:
   - Location: See [Document 05: System Architecture](../05-System-Architecture.md)
   - Scope: Three-tier client-server micro-architecture spanning React frontend, Nginx reverse proxy, FastAPI ASGI backend, and atomic persistent storage vault.

2. **Data Flow Diagrams (Level 0 and Level 1)**:
   - Location: See [Document 06: DFD and UML Diagrams](../06-DFD-and-UML-Diagrams.md#1-data-flow-diagrams-dfd)
   - Scope: Context DFD and detailed subsystem interaction mapping inputs from Patients, Doctors, and Administrators to data stores.

3. **UML Use Case Diagram**:
   - Location: See [Document 06: DFD and UML Diagrams](../06-DFD-and-UML-Diagrams.md#21-use-case-diagram)
   - Scope: Complete mapping of actor roles (Patient, Clinician, Administrator) across 10 functional use cases.

4. **UML Sequence Diagram (End-to-End Image Screening & PDF Download)**:
   - Location: See [Document 06: DFD and UML Diagrams](../06-DFD-and-UML-Diagrams.md#22-sequence-diagram-image-screening-abcd-extraction--pdf-download)
   - Scope: Synchronous and asynchronous lifecycle of image upload, Laplacian quality checking, ABCD extraction, report creation, and PDF byte streaming.

5. **State Transition Diagram (Doctor Account Verification Lifecycle)**:
   - Location: See [Document 06: DFD and UML Diagrams](../06-DFD-and-UML-Diagrams.md#23-state-diagram-doctor-account-verification-lifecycle)
   - Scope: State machine showing transitions from `FormSubmitted` $\rightarrow$ `PendingApproval` (Gated Access) $\rightarrow$ `Active` / `Rejected`.

6. **Entity-Relationship Diagram (ERD)**:
   - Location: See [Document 07: Database Design Specification](../07-Database-Design.md#2-entity-relationship-model-erd)
   - Scope: Relational mapping of `users`, `doctors`, `appointments`, `analyses`, `reports`, and `notifications`.
