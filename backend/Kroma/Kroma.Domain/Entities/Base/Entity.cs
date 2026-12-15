using System;
using System.Collections.Generic;
using System.Text;

namespace Kroma.Domain.Entities.Base
{
    public abstract class Entity
    {
        public int Id { get; private set; }
        public DateTime DataCriacao { get; private set; }
        public DateTime? DataAlteracao { get; private set; }

        protected Entity()
        {
            //Utilizamos "UtcNow" para garantir que a data e hora sejam consistentes em diferentes fusos horários.
            DataCriacao = DateTime.UtcNow;
        }

        protected void AtualizarDataAlteracao()
        {
            DataAlteracao = DateTime.UtcNow;
        }
    }    
} 
