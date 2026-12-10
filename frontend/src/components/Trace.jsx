export default function Trace({ steps }) {
  return (
    <ol className="my-1 border-l-2 border-nova pl-3 text-xs">
      {steps.map((s, i) => <li key={i}><b>{s.agent}:</b> {s.detail}</li>)}
    </ol>
  );
}
