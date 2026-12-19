# 📊 Use Case Diagram - Invoice Archive System

## 🎯 System Overview

**System Name**: Invoice Archive System  
**Purpose**: Mengelola dan mengarsipkan invoice dengan foto digital  
**Actors**: 
- Master Admin (arya@gmail.com)
- Regular User

---

## 🎭 Actors

### **1. Master Admin**
- Memiliki semua hak akses Regular User
- Dapat mengelola user accounts
- Dapat mengakses User Management menu

### **2. Regular User**
- Dapat upload invoice
- Dapat view invoice
- Dapat edit & delete invoice sendiri
- Dapat download PDF
- Dapat view dashboard & reports

### **3. System (External)**
- Supabase Authentication
- Supabase Storage
- Supabase Database

---

## 📋 Use Cases List

### **Authentication (UC-001 to UC-002)**
1. UC-001: Login to System
2. UC-002: Logout from System

### **Dashboard (UC-003)**
3. UC-003: View Dashboard Overview

### **Invoice Management (UC-004 to UC-010)**
4. UC-004: Upload Invoice
5. UC-005: Capture Photo with Camera
6. UC-006: Upload Photo from File
7. UC-007: View All Invoices
8. UC-008: View Invoice Details
9. UC-009: Edit Invoice
10. UC-010: Delete Invoice

### **Photo Management (UC-011 to UC-013)**
11. UC-011: View Invoice Photos
12. UC-012: Add Photo to Invoice
13. UC-013: Delete Photo from Invoice

### **Document Generation (UC-014)**
14. UC-014: Download Invoice as PDF

### **User Management (UC-015 to UC-017)** - Master Admin Only
15. UC-015: View All Users
16. UC-016: Create New User
17. UC-017: Delete User Account

### **Search & Filter (UC-018 to UC-019)**
18. UC-018: Search Invoices
19. UC-019: Filter by Status

---

## 🔄 Use Case Diagram (PlantUML)

```plantuml
@startuml Invoice_Archive_System

left to right direction

' Actors
actor "Master Admin" as MasterAdmin
actor "Regular User" as RegularUser
actor "Supabase\nSystem" as Supabase

' Define inheritance
MasterAdmin --|> RegularUser

rectangle "Invoice Archive System" {
  
  ' Authentication Package
  package "Authentication" {
    usecase "UC-001\nLogin to System" as UC001
    usecase "UC-002\nLogout from System" as UC002
  }
  
  ' Dashboard Package
  package "Dashboard" {
    usecase "UC-003\nView Dashboard\nOverview" as UC003
  }
  
  ' Invoice Management Package
  package "Invoice Management" {
    usecase "UC-004\nUpload Invoice" as UC004
    usecase "UC-005\nCapture Photo\nwith Camera" as UC005
    usecase "UC-006\nUpload Photo\nfrom File" as UC006
    usecase "UC-007\nView All Invoices" as UC007
    usecase "UC-008\nView Invoice\nDetails" as UC008
    usecase "UC-009\nEdit Invoice" as UC009
    usecase "UC-010\nDelete Invoice" as UC010
  }
  
  ' Photo Management Package
  package "Photo Management" {
    usecase "UC-011\nView Invoice\nPhotos" as UC011
    usecase "UC-012\nAdd Photo to\nInvoice" as UC012
    usecase "UC-013\nDelete Photo\nfrom Invoice" as UC013
  }
  
  ' Document Generation Package
  package "Document Generation" {
    usecase "UC-014\nDownload Invoice\nas PDF" as UC014
  }
  
  ' User Management Package
  package "User Management" {
    usecase "UC-015\nView All Users" as UC015
    usecase "UC-016\nCreate New User" as UC016
    usecase "UC-017\nDelete User\nAccount" as UC017
  }
  
  ' Search & Filter Package
  package "Search & Filter" {
    usecase "UC-018\nSearch Invoices" as UC018
    usecase "UC-019\nFilter by Status" as UC019
  }
  
  ' Image Processing
  usecase "Compress Image" as CompressImage
  usecase "Generate Thumbnail" as GenThumbnail
  
  ' Relations - Regular User
  RegularUser --> UC001
  RegularUser --> UC002
  RegularUser --> UC003
  RegularUser --> UC004
  RegularUser --> UC007
  RegularUser --> UC008
  RegularUser --> UC009
  RegularUser --> UC010
  RegularUser --> UC011
  RegularUser --> UC014
  RegularUser --> UC018
  RegularUser --> UC019
  
  ' Relations - Master Admin Only
  MasterAdmin --> UC015
  MasterAdmin --> UC016
  MasterAdmin --> UC017
  
  ' Include relationships
  UC004 ..> UC005 : <<include>>
  UC004 ..> UC006 : <<include>>
  UC004 ..> CompressImage : <<include>>
  
  UC009 ..> UC012 : <<include>>
  UC009 ..> UC013 : <<include>>
  
  UC007 ..> GenThumbnail : <<include>>
  UC011 ..> GenThumbnail : <<include>>
  
  UC014 ..> UC011 : <<include>>
  
  ' Extend relationships
  UC005 ..> UC004 : <<extend>>
  UC006 ..> UC004 : <<extend>>
  
  UC018 ..> UC007 : <<extend>>
  UC019 ..> UC007 : <<extend>>
  
  ' System interactions
  UC001 --> Supabase : authenticate
  UC004 --> Supabase : store data
  UC007 --> Supabase : fetch data
  UC009 --> Supabase : update data
  UC010 --> Supabase : delete data
  UC016 --> Supabase : create user
  
}

@enduml
```

---

## 📝 Use Case Details

### **UC-001: Login to System**
**Actor**: Regular User, Master Admin  
**Precondition**: User memiliki akun valid  
**Main Flow**:
1. User membuka aplikasi
2. System menampilkan login page
3. User memasukkan email dan password
4. System memvalidasi kredensial via Supabase Auth
5. System redirect ke dashboard

**Alternative Flow**:
- 4a. Kredensial invalid → System menampilkan error message

---

### **UC-004: Upload Invoice**
**Actor**: Regular User  
**Precondition**: User sudah login  
**Main Flow**:
1. User membuka Upload Invoice page
2. User memilih metode upload (camera atau file)
3. User capture/upload satu atau lebih foto
4. System compress foto otomatis
5. User mengisi invoice details (number, vendor, date, amount)
6. User submit form
7. System upload foto ke Supabase Storage
8. System save metadata ke database
9. System menampilkan success message

**Alternative Flow**:
- 3a. User cancel upload → Kembali ke step 2
- 8a. Upload gagal → System rollback dan tampilkan error

**Include**: UC-005 (Camera), UC-006 (File Upload), Compress Image

---

### **UC-007: View All Invoices**
**Actor**: Regular User  
**Precondition**: User sudah login  
**Main Flow**:
1. User membuka All Invoices page
2. System fetch data dari database
3. System generate thumbnail untuk setiap invoice
4. System display invoices dalam table (desktop) atau cards (mobile)
5. User dapat lihat: photo, invoice number, vendor, date, amount, status

**Extend**: UC-018 (Search), UC-019 (Filter)

---

### **UC-009: Edit Invoice**
**Actor**: Regular User  
**Precondition**: User sudah login, Invoice exists  
**Main Flow**:
1. User click Edit button pada invoice
2. System fetch invoice details dengan photos
3. System display Edit Invoice Modal
4. User dapat:
   - Edit invoice metadata
   - Add new photos
   - Delete existing photos
5. User click Save Changes
6. System update data di database
7. System refresh invoice list

**Include**: UC-012 (Add Photo), UC-013 (Delete Photo)

---

### **UC-011: View Invoice Photos**
**Actor**: Regular User  
**Precondition**: User sudah login, Invoice has photos  
**Main Flow**:
1. User click photo thumbnail di invoice table
2. System fetch signed URLs untuk semua photos
3. System display full-screen photo gallery modal
4. User dapat:
   - Navigate prev/next photo (arrow keys)
   - Zoom in/out (50% - 300%)
   - View photo details (order, size)
   - Download individual photo
5. User close modal (ESC atau X button)

---

### **UC-014: Download Invoice as PDF**
**Actor**: Regular User  
**Precondition**: User sudah login, Invoice has photos  
**Main Flow**:
1. User click Download button pada invoice
2. System fetch invoice data dan photos
3. System generate PDF client-side:
   - Halaman 1: Invoice metadata
   - Halaman 2+: Photos (1 per page, auto-scaled to A4)
4. System add page numbers
5. System trigger browser download
6. File saved dengan nama: `Invoice_[Number]_[Date].pdf`

**Include**: UC-011 (Fetch Photos)

---

### **UC-015: View All Users** (Master Admin Only)
**Actor**: Master Admin  
**Precondition**: User adalah Master Admin (arya@gmail.com)  
**Main Flow**:
1. Master Admin click User Management menu
2. System verify user role
3. System fetch all user accounts dari Supabase Auth
4. System display user list dengan role badges
5. Master Admin dapat lihat: email, role, created date

**Alternative Flow**:
- 2a. User bukan Master Admin → Menu tidak muncul

---

### **UC-016: Create New User** (Master Admin Only)
**Actor**: Master Admin  
**Precondition**: User adalah Master Admin  
**Main Flow**:
1. Master Admin click "Add New User" button
2. System display create user form
3. Master Admin input: email, password, role
4. Master Admin submit form
5. System create user via Supabase Auth
6. System send confirmation email ke user baru
7. System refresh user list
8. System display success message

**Alternative Flow**:
- 5a. Email sudah terdaftar → Error message
- 5b. Password tidak memenuhi requirement → Error message

---

### **UC-018: Search Invoices**
**Actor**: Regular User  
**Precondition**: User sudah login, Ada invoices  
**Main Flow**:
1. User mengetik query di search box
2. System filter invoices secara real-time
3. System search di: invoice number, vendor name
4. System display filtered results
5. User dapat clear search untuk lihat semua

**Extend**: UC-007 (View All Invoices)

---

### **UC-019: Filter by Status**
**Actor**: Regular User  
**Precondition**: User sudah login  
**Main Flow**:
1. User select status dari dropdown: All, Pending, Approved, Rejected, Review
2. User click Apply Filters
3. System filter invoices berdasarkan status
4. System display filtered results

**Extend**: UC-007 (View All Invoices)

---

## 🔐 Security & Authorization

### **Access Control Matrix**

| Use Case | Regular User | Master Admin |
|----------|--------------|--------------|
| UC-001: Login | ✅ | ✅ |
| UC-002: Logout | ✅ | ✅ |
| UC-003: View Dashboard | ✅ | ✅ |
| UC-004: Upload Invoice | ✅ | ✅ |
| UC-007: View All Invoices | ✅ (own only) | ✅ (own only) |
| UC-009: Edit Invoice | ✅ (own only) | ✅ (own only) |
| UC-010: Delete Invoice | ✅ (own only) | ✅ (own only) |
| UC-014: Download PDF | ✅ | ✅ |
| UC-015: View All Users | ❌ | ✅ |
| UC-016: Create New User | ❌ | ✅ |
| UC-017: Delete User | ❌ | ✅ |

---

## 🎨 Use Case Priority

### **High Priority (Must Have)**
- ✅ UC-001: Login
- ✅ UC-004: Upload Invoice
- ✅ UC-007: View All Invoices
- ✅ UC-009: Edit Invoice
- ✅ UC-014: Download PDF

### **Medium Priority (Should Have)**
- ✅ UC-010: Delete Invoice
- ✅ UC-011: View Photos
- ✅ UC-015: View Users (Master Admin)
- ✅ UC-018: Search Invoices

### **Low Priority (Nice to Have)**
- ⏳ UC-017: Delete User
- ⏳ Advanced Reports
- ⏳ Email Notifications
- ⏳ Batch Operations

---

## 📊 Statistics

**Total Use Cases**: 19  
**Implemented**: 19 (100%) ✅  
**Actors**: 2 (Regular User, Master Admin)  
**Packages**: 6 (Auth, Dashboard, Invoice, Photo, Document, User Management)

---

## 🔄 System Integration Points

### **External Systems:**
1. **Supabase Authentication**: UC-001, UC-016
2. **Supabase Storage**: UC-004, UC-011, UC-012, UC-014
3. **Supabase Database**: UC-004, UC-007, UC-009, UC-010, UC-015
4. **Browser APIs**: 
   - Camera API (UC-005)
   - File API (UC-006)
   - jsPDF Library (UC-014)
   - Image Compression (UC-004, UC-012)

---

## 📱 Platform Support

| Use Case | Desktop | Mobile | Tablet |
|----------|---------|--------|--------|
| All Use Cases | ✅ Full | ✅ Responsive | ✅ Responsive |
| UC-005: Camera | ✅ Webcam | ✅ Native | ✅ Native |
| UC-007: Table View | ✅ Table | ✅ Cards | ✅ Table |

---

**Generated for**: Invoice Archive System  
**Version**: 1.0  
**Date**: 2024  
**Status**: Production Ready ✅
