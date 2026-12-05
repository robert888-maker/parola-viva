export function QuizCaption({
  id,
  caption,
  children,
}: {
  id: string;
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p id={id} className="sr-only">
        {caption}
      </p>
      <div aria-describedby={id}>{children}</div>
    </div>
  );
}
