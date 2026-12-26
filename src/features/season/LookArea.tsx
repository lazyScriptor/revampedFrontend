import { createContext, useContext, useMemo, type ComponentType, type ReactNode } from "react";
import { GlobalStyles } from "@mui/material";
import { ThemeProvider, useTheme, type Theme } from "@mui/material/styles";
import { useBrand } from "@/app/DynamicThemeProvider";
import { createAppTheme } from "@/app/theme";
import { useLook } from "./useLook";

/** The original theme, kept for pages and windows that have no night colours. */
const Original = createContext<Theme | null>(null);

/** The menu and the pages in it. With the original look this changes nothing. */
export function LookArea({ children }: { children: ReactNode }) {
  const original = useTheme();
  const { primary, secondary, accent } = useBrand();
  const look = useLook();
  const theme = useMemo(() => (look ? createAppTheme(primary, secondary, accent, look) : original), [look, original, primary, secondary, accent]);
  return (
    <Original.Provider value={original}>
      <ThemeProvider theme={theme}>
        {look && <GlobalStyles styles={{ "*::-webkit-scrollbar-thumb": { background: look.line } }} />}
        {children}
      </ThemeProvider>
    </Original.Provider>
  );
}

/** Keeps its content in the original colours. */
export function OriginalArea({ when = true, children }: { when?: boolean; children: ReactNode }) {
  const theme = useTheme();
  const original = useContext(Original);
  return <ThemeProvider theme={when && original ? original : theme}>{children}</ThemeProvider>;
}

/** For windows that show paper (bills, slips) or have fixed light colours: always the original look. */
export function onPaper<P extends object>(Window: ComponentType<P>) {
  return function OnPaper(props: P) {
    return (
      <OriginalArea>
        <Window {...props} />
      </OriginalArea>
    );
  };
}
