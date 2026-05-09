/** Allow side-effect CSS imports (e.g. import './styles.css') */
declare module '*.css' {
  const content: Record<string, string>
  export default content
}

/** Vite ?inline CSS imports return the processed stylesheet as a string */
declare module '*.css?inline' {
  const content: string
  export default content
}
