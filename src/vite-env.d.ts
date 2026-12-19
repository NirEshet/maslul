/// <reference types="vite/client" />
interface ImportMetaEnv { readonly VITE_EDITION?: 'demo' | 'product' }
interface ImportMeta { readonly env: ImportMetaEnv }
