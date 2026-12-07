export interface AuthUser {
    id: number;
    email: string;
}


export interface UserRecord extends AuthUser {
    password_hash: string;
}


export interface LoginInput {
    email: string;
    password: string;
}

export interface RegisterInput {
    email: string;
    password: string;
}