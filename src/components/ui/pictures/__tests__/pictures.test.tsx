import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";
import "@/i18n";
import { BigAction, ColumnHeader, LetterFace, MachinePicture, MoneyInput, NoteButtons, PaymentTiles, Stepper, firstGrapheme, machineKindOf } from "..";

const wrap = (ui: React.ReactNode) => render(<ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>);

describe("letter face", () => {
  it("takes the first whole Sinhala letter, not half of it", () => {
    expect(firstGrapheme("චින්තක")).toBe("චි");
    expect(firstGrapheme(" nimal")).toBe("N");
    expect(firstGrapheme("")).toBe("?");
    wrap(<LetterFace name="නිමල් පෙරේරා" />);
    expect(screen.getByTestId("letter-face").textContent).toBe("නි");
  });
});

describe("machine picture", () => {
  it("knows kinds by name or category, in both languages, and guesses nothing", () => {
    expect(machineKindOf("Cement Mixer 1/2 bag")).toBe("mixer");
    expect(machineKindOf("කොන්ක්‍රීට් මික්සර්")).toBe("mixer");
    expect(machineKindOf("Makita HR2470", "Hammer drills")).toBe("drill");
    expect(machineKindOf("SALI Steel Drill Bit 6mm")).toBeNull();
    expect(machineKindOf("Scaffold frame")).toBeNull();
  });

  it("shows the shop's photo, else the drawing, else the letter", () => {
    const { rerender, container } = wrap(<MachinePicture name="Water pump" imageUrl="/uploads/p.jpg" />);
    expect(screen.getByTestId("machine-picture").getAttribute("data-picture")).toBe("photo");
    fireEvent.error(container.querySelector("img")!);
    expect(screen.getByTestId("machine-picture").getAttribute("data-picture")).toBe("pump");
    rerender(<MachinePicture name="Scaffold" />);
    expect(screen.getByTestId("machine-picture").getAttribute("data-picture")).toBe("letter");
    expect(screen.getByTestId("machine-picture").textContent).toBe("S");
  });
});

describe("money", () => {
  it("adds note values", () => {
    const onAdd = vi.fn();
    wrap(<NoteButtons onAdd={onAdd} />);
    fireEvent.click(screen.getByRole("button", { name: "+5000" }));
    expect(onAdd).toHaveBeenCalledWith(5000);
  });

  it("keeps digits only, offers all when empty and clear when filled", () => {
    const onChange = vi.fn();
    const { rerender } = wrap(<MoneyInput value={0} onChange={onChange} label="Paid" all={4500} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Paid" }), { target: { value: "1,2a0" } });
    expect(onChange).toHaveBeenLastCalledWith(120);
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(onChange).toHaveBeenLastCalledWith(4500);
    rerender(<ThemeProvider theme={createAppTheme()}><MoneyInput value={120} onChange={onChange} label="Paid" all={4500} /></ThemeProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it("marks the chosen payment tile and reports the stored method name", () => {
    const onChange = vi.fn();
    wrap(<PaymentTiles value="Cash" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Cash" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Bank" }));
    expect(onChange).toHaveBeenCalledWith("Transfer");
  });
});

describe("stepper, header, big button", () => {
  it("stops at its limits", () => {
    const onChange = vi.fn();
    wrap(<Stepper label="Quantity" value={1} min={1} max={2} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Quantity −" })).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("button", { name: "Quantity +" }));
    expect(onChange).toHaveBeenCalledWith(2);
  });

  it("takes a typed number, and says so when it is too many", () => {
    const onChange = vi.fn();
    const Live = () => {
      const [n, setN] = useState(5);
      return <Stepper label="Days" value={n} min={1} max={40} unit="days" onChange={(v) => { setN(v); onChange(v); }} />;
    };
    wrap(<Live />);
    const box = screen.getByRole("textbox", { name: "Days" }) as HTMLInputElement;
    fireEvent.change(box, { target: { value: "30" } });
    expect(onChange).toHaveBeenLastCalledWith(30);
    fireEvent.change(box, { target: { value: "300" } });
    expect(onChange).toHaveBeenLastCalledWith(40);
    expect(screen.getByRole("alert").textContent).toBe("Most 40");
    fireEvent.blur(box);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(box.value).toBe("40");
  });

  it("emptying it, or a typed 0, changes nothing; − can still go to 0", () => {
    const onChange = vi.fn();
    wrap(<Stepper label="Quantity" value={1} typedMin={1} max={9} onChange={onChange} />);
    const box = screen.getByRole("textbox", { name: "Quantity" }) as HTMLInputElement;
    for (const value of ["", "0", "x"]) fireEvent.change(box, { target: { value } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.blur(box);
    expect(box.value).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Quantity −" }));
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it("ticks a done column and shows a count only when there is one", () => {
    wrap(
      <>
        <ColumnHeader icon="who" title="Who?" state="done" />
        <BigAction label="Print bill" count={2} />
        <BigAction label="Give" count={0} />
      </>,
    );
    expect(screen.getByRole("img", { name: "Done" })).toBeTruthy();
    expect(screen.getAllByTestId("big-action-count")).toHaveLength(1);
  });
});
