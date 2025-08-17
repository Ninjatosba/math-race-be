export declare class DatabaseService {
    connect(): Promise<void>;
    disconnect(): Promise<void>;
}
export declare const db: DatabaseService;
