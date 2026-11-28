import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common';

export function NotFoundPage() {
  return (
    <EmptyState title="Página não encontrada">
      Este endereço não existe. Volte para a <Link to="/">página inicial</Link>.
    </EmptyState>
  );
}
