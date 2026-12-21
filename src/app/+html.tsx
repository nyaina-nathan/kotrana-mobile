import {
  ScrollViewStyleReset,
  useServerDocumentContext,
} from "expo-router/html";
import type { PropsWithChildren } from "react";

const globalStyles = `
  :root {
    --focus-color: #131112;
  }

  [role="button"]:focus-visible,
  [role="link"]:focus-visible,
  [role="switch"]:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--focus-color) !important;
    outline-offset: 3px !important;
  }
`;

// Web-only root HTML. This component runs in Node during static rendering,
// so it must not access browser APIs.
export default function Root({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } =
    useServerDocumentContext();

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no"
        />
        <meta name="theme-color" content="#FFFBFF" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: globalStyles }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
