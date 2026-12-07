-- CreateIndex
CREATE INDEX "comentario_entidade_tipo_entidade_id_criado_em_id_idx" ON "comentario"("entidade_tipo", "entidade_id", "criado_em" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "dashboard_snapshot_planta_id_periodo_id_idx" ON "dashboard_snapshot"("planta_id", "periodo" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "escalonamento_piap_id_id_idx" ON "escalonamento"("piap_id", "id");

-- CreateIndex
CREATE INDEX "escalonamento_nivel_origem_id_idx" ON "escalonamento"("nivel_origem", "id");

-- CreateIndex
CREATE INDEX "escalonamento_nivel_destino_id_idx" ON "escalonamento"("nivel_destino", "id");

-- CreateIndex
CREATE INDEX "indicador_valor_reuniao_id_idx" ON "indicador_valor"("reuniao_id");

-- CreateIndex
CREATE INDEX "indicador_valor_planta_id_periodo_id_idx" ON "indicador_valor"("planta_id", "periodo", "id");

-- CreateIndex
CREATE INDEX "meta_indicador_planta_id_indicador_id_periodo_id_idx" ON "meta_indicador"("planta_id", "indicador_id", "periodo", "id");

-- CreateIndex
CREATE INDEX "piap_reuniao_id_idx" ON "piap"("reuniao_id");

-- CreateIndex
CREATE INDEX "plano_acao_reuniao_id_idx" ON "plano_acao"("reuniao_id");

-- CreateIndex
CREATE INDEX "reuniao_planta_id_id_idx" ON "reuniao"("planta_id", "id");

-- CreateIndex
CREATE INDEX "reuniao_nivel_id_idx" ON "reuniao"("nivel", "id");
