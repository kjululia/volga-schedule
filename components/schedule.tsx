import { createRoot } from "react-dom/client";
import { TearOffCalendar } from "@/components/ui/tear-off-calendar";
import { InteractiveHoverButton } from "@/components/ui/interactive-hover-button";

function local(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

type View = {day:string, today:string, zone:string, select:(value:string)=>void};
const calendar = document.getElementById("padMount");
const today = document.getElementById("todayMount");
if(calendar && today){
  const root = createRoot(calendar);
  const control = createRoot(today);
  const open = (view:View) => {
    root.render(
      <TearOffCalendar key={view.day + view.zone} defaultMonth={local(view.day)}
        today={local(view.today)} initialDay={view.day} onPickDay={view.select}
        zoneLabel={view.zone} locale="ru-RU" weekStartsOn={1} accent="#2f9e9e"
        fontFamily="Geologica, sans-serif" loadNoteFont={false}
      />
    );
  };
  Object.assign(window, { volgaPad: { open, close:()=>root.render(null) } });
  // Native controls stay in place until the React island is ready.
  const native = document.getElementById("now") as HTMLButtonElement;
  control.render(<InteractiveHoverButton text="Сегодня" className="today-react" onClick={()=>native.click()}
    ref={node=>{native.hidden=!!node;}} />);
}
