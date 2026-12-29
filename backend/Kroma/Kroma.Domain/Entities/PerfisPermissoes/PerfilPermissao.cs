namespace Kroma.Domain.Entities.PerfisPermissoes
{
    public class PerfilPermissao  
    {
        public int PerfilAcessoId { get; private set; }
        public int PermissaoId { get; private set; }

        public PerfilPermissao (int perfilAcessoId, 
                                int permissaoId)

        {   PerfilAcessoId = perfilAcessoId;
            PermissaoId    = permissaoId;
        }

        protected PerfilPermissao() { }
    }
 }  
