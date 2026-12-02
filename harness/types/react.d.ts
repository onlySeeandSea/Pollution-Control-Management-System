// Minimal typed stand-ins for @types/react, next, @supabase/supabase-js (harness type-check only).
declare module "react" {
  export type ReactNode = any;
  export type ReactElement = any;
  export type Key = string | number;
  export type SetStateAction<S> = S | ((prev: S) => S);
  export type Dispatch<A> = (value: A) => void;
  export interface RefObject<T> { current: T | null }
  export interface MutableRefObject<T> { current: T }
  export interface Context<T> { Provider: (props: { value: T; children?: ReactNode }) => any }
  type Attrs = { [key: string]: any; onChange?: (e: any) => void; onClick?: (e: any) => void; onSubmit?: (e: any) => void; onMouseEnter?: (e: any) => void; onMouseLeave?: (e: any) => void; onMouseMove?: (e: any) => void };
  export interface HTMLAttributes<T = any> extends Attrs {}
  export interface ButtonHTMLAttributes<T = any> extends Attrs {}
  export interface InputHTMLAttributes<T = any> extends Attrs {}
  export interface TextareaHTMLAttributes<T = any> extends Attrs {}
  export interface SelectHTMLAttributes<T = any> extends Attrs {}
  export interface AnchorHTMLAttributes<T = any> extends Attrs {}
  export interface TdHTMLAttributes<T = any> extends Attrs {}
  export interface ThHTMLAttributes<T = any> extends Attrs {}
  export type FormEvent<T = any> = { preventDefault(): void; target: any; currentTarget: any };
  export type ChangeEvent<T = any> = { target: T };
  export function useState<S>(init: S | (() => S)): [S, Dispatch<SetStateAction<S>>];
  export function useState<S = undefined>(): [S | undefined, Dispatch<SetStateAction<S | undefined>>];
  export function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void;
  export function useMemo<T>(factory: () => T, deps: readonly unknown[]): T;
  export function useCallback<T extends (...args: any[]) => any>(fn: T, deps: readonly unknown[]): T;
  export function useRef<T>(init: T): MutableRefObject<T>;
  export function useRef<T>(init: T | null): RefObject<T>;
  export function useContext<T>(ctx: Context<T>): T;
  export function createContext<T>(defaultValue: T): Context<T>;
  export function useId(): string;
  export function useSyncExternalStore<T>(subscribe: (cb: () => void) => () => void, get: () => T, server?: () => T): T;
  export function forwardRef<T, P = {}>(render: (props: P, ref: any) => any): (props: P & { ref?: any }) => any;
  export const Fragment: (props: { children?: ReactNode; key?: Key }) => any;
}
declare module "react/jsx-runtime" { export const jsx: any; export const jsxs: any; export const Fragment: any; }
declare module "react-dom/client" { export function createRoot(el: Element): { render(n: any): void }; }
declare namespace JSX {
  interface Element {}
  interface IntrinsicElements { [name: string]: { [k: string]: any; onChange?: (e: any) => void; onClick?: (e: any) => void; onSubmit?: (e: any) => void } }
  interface IntrinsicAttributes { key?: string | number }
}
declare module "next" {
  export type Metadata = { [k: string]: any };
  export type Viewport = { [k: string]: any };
  export type NextConfig = { [k: string]: any };
}
declare module "next/link" {
  const Link: (props: { href: string; children?: any; className?: string; [k: string]: any }) => any;
  export default Link;
}
declare module "next/navigation" {
  export function usePathname(): string | null;
  export function useRouter(): { push(h: string): void; replace(h: string): void; back(): void; refresh(): void };
  export function useParams<T = Record<string, string>>(): T;
}
declare module "@supabase/supabase-js" {
  export type SupabaseClient = any;
  export function createClient(url: string, key: string, opts?: any): SupabaseClient;
}
declare module "*.css";
