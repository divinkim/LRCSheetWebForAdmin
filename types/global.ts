
export type AttendancesResponseDto = {
    data: AttendanceListDto[]
};

export type Attendance = {
    arrivalTime: string | null;
    resumeTime: string | null;
    breakStartTime: string | null;
    departureTime: string | null;
    dailySalary: string | null;
    status: string | null;
    netSalary: string | null;
};

export type PresenceItem = AttendancesResponseDto['data'][number]

export type WeekDay = {
    id: number;
    name: string;
    number: string;
    createdAt: string;
    updatedAt: string;
};

export type PlanningType = {
    id: number;
    title: string;
    description: string;
    createdAt: string;
    updatedAt: string;
    EnterpriseId: number;
};

export type Planning = {
    id: number;
    startTime: string;
    breakingStartTime: string;
    resumeEndTime: string;
    endTime: string;
    EnterpriseId: number
};


export type Enterprise = {
    id: number;
    CityId: number;
    CountryId: number;
    createdAt: string;
    updatedAt: string;
    name: string;
    description: string;
    logo: string;
    activityDomain: string;
    phone: string;
    email: string;
    address: string;
    website: string;
    latitude: string;
    longitude: string;
    legalForm: string;
    rccm: string;
    nui: string | null;
    paymentMode: "AUTO" | "MANUAL";
    paymentFrequency: string | "MONTHLY" | "QUARTERLY" | "SEMI_ANNUAL" | "ANNUAL",
    subscriptionStatus: string | "ACTIVE" | "INACTIVE" | "WAITING";
    SubscriptionTypeId: number | null,
    EnterpriseId: number | null;
    toleranceTime: string;
    pourcentageOfHourlyDeduction: string;
    maxToleranceTime: string;
    maxPourcentageOfHourlyDeduction: string;
    MainEnterpriseId: number | null;
    subscriptionExpiresAt: Date | null | string | undefined
    City: City;
    Country: Country
    SusbcriptionType: ListSubscribeTypeDto
    [key: string]: string | null | number | Date | undefined | Country | City | ListSubscribeTypeDto | any
};

export type EnterpriseDto = {
    CityId: number;
    CountryId: number;
    createdAt: string;
    updatedAt: string;
    name: string;
    description: string;
    logo: string;
    activityDomain: string;
    phone: string;
    email: string;
    address: string;
    website: string;
    latitude: string;
    longitude: string;
    legalForm: string;
    rccm: string;
    nui: string | null;
    paymentMode: "AUTO" | "MANUAL";
    paymentFrequency: string | "MONTHLY" | "QUARTERLY" | "SEMI_ANNUAL" | "ANNUAL",
    subscriptionStatus: string | "ACTIVE" | "INACTIVE" | "WAITING";
    EnterpriseId: number | null;
    toleranceTime: string;
    pourcentageOfHourlyDeduction: string;
    maxToleranceTime: string;
    maxPourcentageOfHourlyDeduction: string;
    MainEnterpriseId: number | null;
    SubscriptionTypeId: number | null,
    subscriptionExpiresAt: string | null
    [key: string]: any
};

export type EnterprisesResponseDto = {
    message: string,
    data: Enterprise[]
}

export type EnterpriseResponseDto = {
    message: string,
    data: Enterprise
}

// Type d'un élément individuel de votre réponse
export type EmployeeScheduleItem = {
    id: number;
    WeekDaysId: number;
    PlanningTypeId: number;
    PlanningId: number;
    UserId: number;
    updatedAt: string | null;
    createdAt: string;
    EnterpriseId: number;
    WeekDay: WeekDay;
    PlanningType: PlanningType;
    Planning: Planning;
    User: User;
    Enterprise: Enterprise;
};

// Type racine si la réponse API contient la clé "data"
export type EmployeeScheduleResponse = {
    data: EmployeeScheduleItem;
};

export type AttendanceSalary = {
    id: number;
    netSalary: string;
    dailySalary: string;
};

export type AttendanceUser = {
    id: number;
    firstname: string;
    lastname: string;
    photo: string;
};

export type AttendancePlanning = {
    id: number;
    title: string;
    startTime: string;
    endTime: string;
};

export type AttendanceEnterprise = {
    id: number;
    name: string;
    logo: string;
    MainEnterpriseId: number;
};

// Type d'un élément individuel de présence (le contenu de `data`)
export type AttendanceListDto = {
    id: number,
    arrivalTime: string;
    subscriptionStatus: string;
    subscriptionType: string;
    departureTime: string;
    breakStartTime: string;
    resumeTime: string;
    UserId: number;
    SalaryId: number;
    PlanningId: number;
    EnterpriseId: number;
    isConfirmedReason: null | "PENDING" | "DENIED" | "ACCEPTED";
    status: string;
    mounth: number;
    Salary: AttendanceSalary;
    User: AttendanceUser;
    Planning: AttendancePlanning;
    Enterprise: AttendanceEnterprise;
    createdAt: string
};

export type AttendancesListDto = {
    data: AttendanceListDto[]
}


export type DepartmentPost = {
    id: number;
    name: string;
    description: string;
    createdAt: string;
    updatedAt: string;
    EnterpriseId: number;
    Enterprise: Enterprise
};

export type DepartmentsPostResponseDto = {
    message: string,
    data: DepartmentPost[]
};

export type DepartmentPostResponseDto = {
    message: string,
    data: DepartmentPost
};

// export type Post = {
//     // id: number;
//     title: string;
//     description: string;
//     // EnterpriseId: number;
//     // DepartmentPostId: number;
//     // createdAt: string;
//     // updatedAt: string;
// };

export type Country = {
    id: number;
    name: string;
    code: string;
    City: City[];
    createdAt: string;
    updatedAt: string;
};

export type CountryDto = {
    name: string;
    code: string;
};

export type District = {
    id: number;
    name: string;
    CityId: number;
    createdAt: string;
    updatedAt: string;
    CountryId: number;
};

// Modèle utilisateur (correspondant au sous-objet `data`)
export type User = {
    id: number;
    firstname: string;
    lastname: string;
    phone: string;
    address: string;
    birthDate: string;
    email: string;
    status: boolean;
    gender: string;
    photo: string;
    password?: string;
    EnterpriseId: number;
    MainEnterpriseId: number;
    DepartmentPostId: number;
    PostId: number;
    marialStatus: string;
    SalaryId: number;
    CountryId: number;
    CityId: number;
    DistrictId: number;
    QuarterId: number;
    createdAt: string;
    updatedAt: string;
    PlanningId: number;
    PlanningTypeId: number;
    ContractTypeId: number;
    ContractId: number;
    role: string;
    adminService: string;
    working_days_count: number | null,
    // Relations
    Enterprise: Enterprise;
    DepartmentPost: DepartmentPost;
    Post: Post;
    Planning: Planning;
    PlanningType: PlanningType;
    ContractType: ContractType;
    Contract: Contract;
    Salary: Salary;
    Country: Country;
    City: City;
    District: District;
    Quarter: Quarter;

};

// Structure globale de la réponse API
export type UserResponseDto = {
    message: string;
    data: User;
};

export type UsersResponseDto = {
    message: string;
    data: User[];
};

export interface AttendanceDto {
    arrivalTime: string;
    departureTime: string;
    breakStartTime: string;
    resumeTime: string;
    UserId: number;
    SalaryId: number;
    PlanningId: number;
    EnterpriseId: number;
    status: string;
    mounth: number;
    field: string;
}

// Si tu utilises class-validator / NestJS :
export type CreateAttendanceDto = {
    arrivalTime: string;
    departureTime: string;
    breakStartTime: string;
    resumeTime: string;
    UserId: number;
    SalaryId: number;
    PlanningId: number;
    EnterpriseId: number;
    status: string;
    mounth: number;
    field: string;
}

export type CreateAttendanceResponseDto = {
    message: string,
    data: CreateAttendanceDto
}
// Type de la réponse globale reçue de l'API
export type AttendanceSingleResponseDto = {
    data: AttendanceListDto;
};

export type Report = {
    id: number;
    title: string;
    UserId: number;
    content: string;
    files: string | null;
    dayIndice: number;
    monthIndice: number;
    adminResponse: string | null;
    EnterpriseId: number;
    createdAt: string;
    updatedAt: string;
    User: User;
    Enterprise: Enterprise;
}

export interface ReportResponseDto {
    message: string;
    data: Report;
}

export interface ReportsResponseDto {
    message: string;
    data: Report[];
}

export type AppointmentDto = {
    fullName: string;
    email: string;
    phone: string;
    UserId: number;
    date: string;
    time: string;
    reason: string;
    status: 'CONFIRMED' | 'PENDING' | 'CANCELLED' | string;
};

export type AppointmentListDto = {
    id: number;
    fullName: string;
    email: string;
    phone: string;
    UserId: number;
    date: string;
    time: string;
    reason: string;
    status: 'CONFIRMED' | 'PENDING' | 'CANCELLED' | string;
    User: {
        lastname: string,
        firstname: string
        photo: string
    }
};

export type AppointmentsResponseDto = {
    message: string;
    data: AppointmentListDto[];
};

export type AppointmentSingleResponseDto = {
    message: string;
    data: AppointmentListDto;
};

export type UploadFileResponseDto = {
    message: string;
    filePath: string;
    filename: string;
    mimetype: string;
    size: number;
};

type AdminUser = {
    id: string | number;
    fullname?: string | null;
    firstname?: string;
    lastname?: string;
    email: string;
    phone?: string | null;
    photo?: string | null;
    image?: string;
    authToken: string;
    refreshToken: string;
    role?: string;
    adminRole?: string;
    EnterpriseId: number;
    MainEnterpriseId?: number | null;
    Enterprise?: { MainEnterpriseId?: number | null } | null;
    ServiceTypeId?: number | null;
    status?: boolean;
};

export type LoginAdminResponseDto = {
    status: boolean;
    message: string;
    admin: AdminUser;
};

type AuthTokens = {
    accessToken: string;
    refreshToken: string;
};

export type RefreshTokenResponseDto = {
    message: string;
    data: AuthTokens;
};

export type VerifyOtpResponse = {
    resetToken: string;
    expiresIn: number;
};

export type UsersPlanningsDto = {
    id: number;
    WeekDaysId: number;
    PlanningTypeId: number;
    PlanningId: number;
    UserId: number;
    EnterpriseId: number;
    createdAt: string;
    updatedAt: string;
    WeekDay: WeekDay;
    PlanningType: PlanningType;
    Planning: Planning;
    User: User;
    Enterprise: Enterprise;
};

export type UsersPlanningsResponseDto = {
    message: string;
    data: UsersPlanningsDto[];
};

export type CountryResponseDto = {
    message: string;
    data: Country[];
};

export type PlanningsResponseDto = {
    message: string;
    data: Planning[];
};

export interface Department {
    id: number;
    name: string;
    description: string;
    EnterpriseId: number | null;
    createdAt: string;
    updatedAt: string;
    Enterprise?: Enterprise | null;
    User?: User[];
    Post?: Post[];
}

export type DepartmentsResponseDto = {
    message: string,
    data: Department[]
}

// --- TYPES DE RÉPONSE API GENÉRIQUES ---

export type PostsResponseDto = {
    message: string;
    data: Post[];
}

export interface Salary {
    id: number;
    grossSalary: string;
    dailySalary: string;
    netSalary: string;
    EnterpriseId: number | null;
    PostId: number | null;
    createdAt: string;
    updatedAt: string;
    Enterprise: Enterprise;
    Post: Post;
    User: User[];
}

export type SalariesResponseDto = {
    message: "success",
    data: Salary[],
}

export type SalaryResponseDto = {
    message: "success",
    data: Salary,
}

export interface ContractType {
    id: number;
    title: string;
    description: string | null;
    EnterpriseId: number | null;
    createdAt: string;
    updatedAt: string;
    Enterprise: Enterprise;
    User: User;
}

export type ContractTypesResponseDto = {
    message: string,
    data: ContractType[]
}

export type ContractTypeResponseDto = {
    message: string,
    data: ContractType
}

export interface Contract {
    id: number;
    startDate: string | null;
    endDate: string | null;
    delay: string | null;
    ContractTypeId: number | null;
    EnterpriseId: number | null;
    createdAt: string;
    updatedAt: string;
    ContractType: ContractType;
    status: 'ACTIVE' | 'INACTIVE';
    Enterprise: Enterprise;
    User: User[];
}

export type ContractsResponseDto = {
    message: string,
    data: Contract[]
}

export interface City {
    id?: number;
    name: string;
    CountriesTypeId: number | null;
    CountryId: number | null;
    createdAt?: string;
    updatedAt?: string;
    Country?: Country;
}

export type CitiesResponseDto = {
    message: 'success',
    data: City[]
}

export type CitiyResponseDto = {
    message: 'success',
    data: City
}

export interface DistrictDto {
    id: number;
    name: string;
    CityId: number;
    CountryId: number;
    createdAt: string;
    updatedAt: string;
    City: City;
    Country: Country;
    User: User[];
}

export type DistrictResponseDto = {
    message: string,
    data: District[]
}

export interface Quarter {
    name: string;
    DistrictId: number | null;
    District?: District | null;
    CityId: number | null;
    City?: City | null;
    CountryId: number | null;
    Country?: Country | null;
}

export type QuartersResponseDto = {
    message: string,
    data: Quarter[]
}


export type QuarterResponseDto = {
    message: string,
    data: Quarter
}

export interface Post {
    id: number;
    title: string;
    description: string;
    EnterpriseId: number;
    DepartmentPostId: number;
    createdAt: string;
    updatedAt: string;
    Enterprise: Enterprise;
    DepartmentPost: DepartmentPost;
    User: User[];
    Salary: Salary[];
}

export type PostResponseDto = {
    message: string,
    data: Post
}


export type PotsResponseDto = {
    message: string,
    data: Post[]
}

export interface ChatDto {
    id: number;
    senderId: number;
    receiverId: number;
    EnterpriseId: number;
    content: string;
    file: string | null;
    role: 'CLIENT' | 'ADMIN' | string;
    status: string;
    title: string;
    callStatus: boolean;
    callDuration: number;
    Enterprise: Enterprise[];
    createdAt: string
}

export type ChatsResponseDto = {
    message: string,
    data: ChatDto[]
}

export interface NotificationDto {
    id: number;
    title: string;
    description: string;
    EnterpriseId: number;
    isConfirmedReason: null | "PENDING" | "DENIED" | "ACCEPTED";
    adminComment?: string | null;
    UserId: number;
    createdAt: string;
    status: "unread " | "read";
    updatedAt: string;
    User: User;
    Enterprise: Enterprise;
    file: string
}

export type NotificationsResponseDto = {
    message: string,
    data: NotificationDto[]
}

export type Status = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export type LeaveDto = {
    LeaveTypeId: number;
    startDate: string;
    endDate: string;
    reason: string;
    status: Status;
    rejectedReason: string | null;
    UserId: number;
    [key: string]: string | number | null
};


export type LeaveListDto = {
    id: number;
    LeaveTypeId: number;
    startDate: string;
    endDate: string;
    reason: string;
    status: Status;
    User: User;
    LeaveType: LeaveTypeDto;
    rejectedReason?: string | null;
    UserId: number;
    [key: string]: undefined | string | number | null | any;
}

export type LeaveListResponseDto = {
    message: string,
    data: LeaveListDto
}

export type LeaveListsResponseDto = {
    message: string,
    data: LeaveListDto[]
}

export type LeaveTypeDto = {
    title: string;
    description: string;
    EnterpriseId: number;
    [key: string]: string | number | null;
};

export type LeaveTypeListDto = {
    id: number;
    title: string;
    description: string;
    EnterpriseId: number;
    Enterprise: EnterpriseDto;
    [key: string]: undefined | string | number | null | any;
};

export type LeaveTypeListResponseDto = {
    message: string;
    data: LeaveTypeListDto;
};

export type LeaveTypeListsResponseDto = {
    message: string;
    data: LeaveTypeListDto[];
};

export type CreateSubscribeTypeDto = {
    title: string;
    price: string;
    status: string;
}

export type ListSubscribeTypeDto = {
    id: number;
    title: string;
    price: string;
    status: string;
    Enterprise: Enterprise;
}

export type SubscribeListTypeResponseDto = {
    title: string;
    data: ListSubscribeTypeDto;
}

export type SubscribeListTypesResponseDto = {
    title: string;
    data: ListSubscribeTypeDto[];
}

export interface ServiceType {
    id: number;
    name: string;
    code?: string | null;
    description?: string | null;
    EnterpriseId: number;
    Enterprise?: Enterprise;
    Admins?: AdminAccount[];
    createdAt?: string;
    updatedAt?: string;
    [key: string]: any;
}

export type ServiceTypeDto = {
    name: string;
    code?: string | null;
    description?: string | null;
    EnterpriseId: number;
};

export type ServiceTypesResponseDto = {
    message: string;
    data: ServiceType[];
};

export type ServiceTypeResponseDto = {
    message: string;
    data: ServiceType;
};

export interface AdminDtoList {
    id: number;
    fullname?: string | null;
    email: string;
    phone?: string | null;
    photo?: string | null;
    password?: string;
    role: string;
    EnterpriseId: number;
    ServiceTypeId?: number | null;
    status: boolean;
    Enterprise: Enterprise;
    ServiceType?: ServiceType | null;
}

export interface AdminDtoResponseList {
    message: string;
    data: AdminDtoList;
}

export interface AdminDtoResponseLists {
    message: string;
    data: AdminDtoList[];
}

export type AdminRole =
    | "SUPER_ADMIN_PLATFORM"
    | "SUPER_ADMIN_ENTERPRISE"
    | "ENTERPRISE_ADMIN"
    | "Reception_Admin";

export interface AdminAccount {
    id: number;
    fullname?: string | null;
    email: string;
    phone?: string | null;
    photo?: string | null;
    password?: string;
    role: AdminRole | string;
    EnterpriseId: number;
    ServiceTypeId?: number | null;
    status: boolean;
    createdAt?: string;
    updatedAt?: string;
    Enterprise?: Enterprise;
    ServiceType?: ServiceType | null;
    [key: string]: any;
}

export type AdminAccountDto = {
    fullname?: string | null;
    email: string;
    phone?: string | null;
    password?: string;
    photo?: string | null;
    role: string;
    EnterpriseId: number;
    ServiceTypeId?: number | null;
    status?: boolean;
    [key: string]: any;
};

export type AdminAccountResponseDto = {
    message: string;
    data: AdminAccount;
};

export type AdminAccountsResponseDto = {
    message: string;
    data: AdminAccount[];
};

export type ExpensePaymentMethod =
    | "CASH"
    | "MOBILE_MONEY"
    | "BANK_TRANSFER"
    | "CARD"
    | "CHECK"
    | "OTHER";

export type ExpenseStatus = "PAID" | "PENDING";

export interface Expense {
    id: number;
    label: string;
    category: string;
    amount: number | string;
    date: string;
    paymentMethod: ExpensePaymentMethod;
    status: ExpenseStatus;
    supplier?: string | null;
    reference?: string | null;
    note?: string | null;
    EnterpriseId: number;
    Enterprise?: Enterprise;
    createdAt: string;
    updatedAt: string;
    [key: string]: any;
}

export type ExpenseDto = {
    label: string;
    category: string;
    amount: number | string;
    date: string;
    paymentMethod: ExpensePaymentMethod;
    status: ExpenseStatus;
    supplier?: string;
    reference?: string;
    note?: string;
    EnterpriseId: number | null;
    [key: string]: any;
};

export type ExpensesResponseDto = {
    message: string;
    data: Expense[];
};

export type ExpenseResponseDto = {
    message: string;
    data: Expense;
};

export type FiscalDeclarationType =
    | "TVA"
    | "IS"
    | "IRPP"
    | "CNPS"
    | "CFP"
    | "PATENTE"
    | "CAC"
    | "RETENUE_SOURCE"
    | "IMPOT"
    | "OTHER"
    | (string & {});

export type FiscalDeclarationStatus =
    | "DRAFT"
    | "PENDING"
    | "DECLARED"
    | "PAID"
    | "OVERDUE";

export interface FiscalDeclaration {
    id: number;
    reference?: string | null;
    type: FiscalDeclarationType;
    period: string;
    dueDate: string;
    amount: number | string;
    penaltyAmount?: number | string | null;
    status: FiscalDeclarationStatus;
    authority?: string | null;
    note?: string | null;
    EnterpriseId: number;
    Enterprise?: Enterprise;
    createdAt: string;
    updatedAt: string;
    [key: string]: any;
}

export type FiscalDeclarationDto = {
    reference?: string;
    type: FiscalDeclarationType;
    period: string;
    dueDate: string;
    amount: number | string;
    penaltyAmount?: number | string | null;
    status: FiscalDeclarationStatus;
    authority?: string;
    note?: string;
    EnterpriseId: number | null;
    [key: string]: any;
};

export type FiscalDeclarationsResponseDto = {
    message: string;
    data: FiscalDeclaration[];
};

export type FiscalDeclarationResponseDto = {
    message: string;
    data: FiscalDeclaration;
};

export type FiscalTaxFrequency = "MONTHLY" | "QUARTERLY" | "SEMI_ANNUAL" | "ANNUAL" | "ONE_TIME";

export type FiscalTaxStatus = "ACTIVE" | "INACTIVE";

export interface FiscalTax {
    id: number;
    name: string;
    code?: string | null;
    type: FiscalDeclarationType;
    rate?: number | string | null;
    frequency: FiscalTaxFrequency;
    authority?: string | null;
    description?: string | null;
    status: FiscalTaxStatus;
    EnterpriseId: number;
    Enterprise?: Enterprise;
    createdAt: string;
    updatedAt: string;
    [key: string]: any;
}

export type FiscalTaxDto = {
    name: string;
    code?: string;
    type: FiscalDeclarationType;
    rate?: number | string | null;
    frequency: FiscalTaxFrequency;
    authority?: string;
    description?: string;
    status: FiscalTaxStatus;
    EnterpriseId: number | null;
    [key: string]: any;
};

export type FiscalTaxesResponseDto = {
    message: string;
    data: FiscalTax[];
};

export type FiscalTaxResponseDto = {
    message: string;
    data: FiscalTax;
};

export type CrmContactType = "CLIENT" | "LEAD";
export type CrmContactStatus = "ACTIVE" | "INACTIVE" | "PROSPECT" | "LOST";

export interface CrmContact {
    id: number;
    name: string;
    companyName?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    type: CrmContactType;
    status: CrmContactStatus;
    source?: string | null;
    note?: string | null;
    EnterpriseId: number;
    Enterprise?: Enterprise;
    createdAt: string;
    updatedAt: string;
    [key: string]: any;
}

export type CrmContactDto = {
    name: string;
    companyName?: string;
    email?: string;
    phone?: string;
    address?: string;
    type: CrmContactType;
    status: CrmContactStatus;
    source?: string;
    note?: string;
    EnterpriseId: number | null;
    [key: string]: any;
};

export type CrmContactsResponseDto = { message: string; data: CrmContact[]; };
export type CrmContactResponseDto = { message: string; data: CrmContact; };

export type SalesOrderType = "QUOTE" | "ORDER";
export type SalesOrderStatus = "DRAFT" | "SENT" | "ACCEPTED" | "CONFIRMED" | "DELIVERED" | "CANCELLED" | "PAID";

export interface SalesOrder {
    id: number;
    reference?: string | null;
    type: SalesOrderType;
    status: SalesOrderStatus;
    clientName?: string | null;
    CrmContactId?: number | null;
    CrmContact?: CrmContact;
    issueDate: string;
    dueDate?: string | null;
    totalAmount: number | string;
    note?: string | null;
    EnterpriseId: number;
    Enterprise?: Enterprise;
    createdAt: string;
    updatedAt: string;
    [key: string]: any;
}

export type SalesOrderDto = {
    reference?: string;
    type: SalesOrderType;
    status: SalesOrderStatus;
    clientName?: string;
    CrmContactId?: number | null;
    issueDate: string;
    dueDate?: string;
    totalAmount: number | string;
    note?: string;
    EnterpriseId: number | null;
    [key: string]: any;
};

export type SalesOrdersResponseDto = { message: string; data: SalesOrder[]; };
export type SalesOrderResponseDto = { message: string; data: SalesOrder; };

export type StockProductStatus = "ACTIVE" | "INACTIVE";

export interface StockProduct {
    id: number;
    name: string;
    sku?: string | null;
    category?: string | null;
    unit?: string | null;
    purchasePrice?: number | string | null;
    salePrice?: number | string | null;
    stockQuantity: number | string;
    minStockLevel?: number | string | null;
    status: StockProductStatus;
    description?: string | null;
    EnterpriseId: number;
    Enterprise?: Enterprise;
    createdAt: string;
    updatedAt: string;
    [key: string]: any;
}

export type StockProductDto = {
    name: string;
    sku?: string;
    category?: string;
    unit?: string;
    purchasePrice?: number | string;
    salePrice?: number | string;
    stockQuantity: number | string;
    minStockLevel?: number | string;
    status: StockProductStatus;
    description?: string;
    EnterpriseId: number | null;
    [key: string]: any;
};

export type StockProductsResponseDto = { message: string; data: StockProduct[]; };
export type StockProductResponseDto = { message: string; data: StockProduct; };

export type StockWarehouseStatus = "ACTIVE" | "INACTIVE";

export interface StockWarehouse {
    id: number;
    name: string;
    code?: string | null;
    address?: string | null;
    manager?: string | null;
    status: StockWarehouseStatus;
    EnterpriseId: number;
    Enterprise?: Enterprise;
    createdAt: string;
    updatedAt: string;
    [key: string]: any;
}

export type StockWarehouseDto = {
    name: string;
    code?: string;
    address?: string;
    manager?: string;
    status: StockWarehouseStatus;
    EnterpriseId: number | null;
    [key: string]: any;
};

export type StockWarehousesResponseDto = { message: string; data: StockWarehouse[]; };
export type StockWarehouseResponseDto = { message: string; data: StockWarehouse; };

export type StockMovementType = "IN" | "OUT" | "ADJUSTMENT" | "TRANSFER";

export interface StockMovement {
    id: number;
    reference?: string | null;
    type: StockMovementType;
    StockProductId: number;
    StockProduct?: StockProduct;
    StockWarehouseId?: number | null;
    StockWarehouse?: StockWarehouse;
    quantity: number | string;
    reason?: string | null;
    date: string;
    note?: string | null;
    EnterpriseId: number;
    Enterprise?: Enterprise;
    createdAt: string;
    updatedAt: string;
    [key: string]: any;
}

export type StockMovementDto = {
    reference?: string;
    type: StockMovementType;
    StockProductId: number | null;
    StockWarehouseId?: number | null;
    quantity: number | string;
    reason?: string;
    date: string;
    note?: string;
    EnterpriseId: number | null;
    [key: string]: any;
};

export type StockMovementsResponseDto = { message: string; data: StockMovement[]; };
export type StockMovementResponseDto = { message: string; data: StockMovement; };

export type AccountingJournalSource = "EXPENSE" | "FISCAL_DECLARATION" | "SALE";
export type AccountingEntryDirection = "DEBIT" | "CREDIT";

export interface AccountingJournalEntry {
    id: string;
    source: AccountingJournalSource;
    sourceId: number;
    date: string;
    timestamp: number;
    reference: string;
    label: string;
    category: string;
    direction: AccountingEntryDirection;
    amount: number;
    status: string;
    EnterpriseId: number;
    note: string;
}

export interface AccountingFilters {
    search: string;
    source: AccountingJournalSource | "all";
    status: string;
    month: number | "all";
    year: number | "all";
    enterpriseId: number | "all";
    type: string;
}

export interface AccountingBreakdownItem {
    value: string;
    label: string;
    amount: number;
    penalty?: number;
    count?: number;
    percentage: number;
}

export interface AccountingMonthlyPoint {
    month: number;
    year: number;
    label: string;
    revenue: number;
    expenses: number;
    fiscal: number;
}

export interface AccountingSummary {
    revenue: number;
    expenses: number;
    fiscalCharges: number;
    fiscalPaid: number;
    fiscalPending: number;
    fiscalOverdue: number;
    penalties: number;
    netResult: number;
    payrollEstimate: number;
    expensesPaid: number;
    expensesPending: number;
    activeTaxes: number;
    salariesCount: number;
    declarationCount: number;
    expenseCount: number;
    saleCount: number;
}

export type FiscalDeadlineBucket = "OVERDUE" | "SOON" | "LATER" | "SETTLED";

export interface FiscalDeadline {
    id: number;
    reference: string;
    type: FiscalDeclarationType;
    period: string;
    dueDate: string;
    amount: number;
    penaltyAmount: number;
    status: FiscalDeclarationStatus;
    authority: string;
    EnterpriseId: number;
    daysUntil: number;
    bucket: FiscalDeadlineBucket;
}

