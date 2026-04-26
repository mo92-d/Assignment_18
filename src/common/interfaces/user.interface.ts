import { GenderEnum, ProviderEnum, RoleEnum } from "../enum";

export interface IUser {
    firstName: string;
    lastName: string;
    username?: string;
    email: string;
    password: string;
    slug:string;
    oldPasswords: [String],
    phone?: string;
    profilePicture?: string;
    profileCoverPictures?: string;

    gender: GenderEnum;
    role: RoleEnum;
    provider: ProviderEnum;

    changeCredentialsTime?: Date;
    DOB?: Date;
    confirmEmail?: Date;

    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date;
    restoredAt?: Date;
     extra:{
        name:string
    }
}