interface AlertProps {
  kind: 'error' | 'success';
  message: string;
}

export default function Alert({ kind, message }: AlertProps) {
  return <p className={`alert alert-${kind}`}>{message}</p>;
}
