import { z } from 'zod';

/**
 * Esquemas de validación Zod para formularios de Agentes
 * Se integran con Angular Reactive Forms
 */

/**
 * Esquema para crear un nuevo agente
 */
export const newAgentSchema = z.object({
  name: z
    .string()
    .min(1, 'El nombre es requerido')
    .max(100, 'El nombre no puede exceder 100 caracteres'),
  type: z.string().optional(),
  description: z.string().optional(),
  skills: z.string().optional(),
  examples: z.string().optional(),
  output: z.string().optional(),
  prompt: z
    .string()
    .min(1, 'El prompt es requerido')
    .max(5000, 'El prompt no puede exceder 5000 caracteres'),
  integrations: z.array(z.string()).optional().default([]),
});

/**
 * Tipo inferido del esquema
 */
export type NewAgentFormData = z.infer<typeof newAgentSchema>;

/**
 * Esquema para actualizar un agente existente
 */
export const updateAgentSchema = newAgentSchema.extend({
  id: z.string().min(1, 'El ID es requerido'),
});

/**
 * Tipo inferido del esquema de actualización
 */
export type UpdateAgentFormData = z.infer<typeof updateAgentSchema>;

/**
 * Validador personalizado para usar con Angular Reactive Forms
 * Valida un FormGroup completo contra un esquema de Zod
 */
export function zodValidator(schema: z.ZodSchema) {
  return (control: any) => {
    const result = schema.safeParse(control.value);

    if (result.success) {
      return null; // Sin errores
    }

    // Convertir errores de Zod a formato de Angular
    const errors: Record<string, any> = {};
    result.error.issues.forEach((issue: z.ZodIssue) => {
      const path = issue.path.join('.');
      errors[path] = {
        message: issue.message,
        code: issue.code,
      };
    });

    return errors;
  };
}

/**
 * Validador para un FormControl individual usando Zod
 */
export function zodFieldValidator(schema: z.ZodSchema) {
  return (control: any) => {
    const result = schema.safeParse(control.value);

    if (result.success) {
      return null;
    }

    // Devolver el primer error encontrado
    const firstError = result.error.issues[0];
    return {
      zodError: {
        message: firstError?.message || 'Error de validación',
        code: firstError?.code,
      },
    };
  };
}
