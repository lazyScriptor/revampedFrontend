import { Component, type ComponentType, type ReactNode } from "react";

/** A broken decoration disappears; the page around it carries on. */
class Harmless extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    return this.state.broken ? null : this.props.children;
  }
}

/** One place on a page that a festival may fill: <SeasonPart of={season?.dashboard?.CardTrim} index={2} /> */
export function SeasonPart<P extends object>({ of: Part, ...props }: { of?: ComponentType<P> } & P) {
  if (!Part) return null;
  return (
    <Harmless>
      <Part {...(props as unknown as P)} />
    </Harmless>
  );
}
