import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('snippets')
export class Snippet {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  @Column('text')
  content: string;

  @Column({ length: 255 })
  title: string;

  @Column({ length: 100, default: 'General' })
  category: string;

  @Column({ length: 40, default: 'bash' })
  language: string;

  @Column('text', { array: true, default: '{}' })
  tags: string[];

  @Column('text')
  explanation_my: string;

  @Column({ name: 'is_pinned', default: false })
  isPinned: boolean;

  @Column({ name: 'copy_count', default: 0 })
  copyCount: number;

  @Column({ name: 'last_used_at', type: 'timestamptz', nullable: true })
  lastUsedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
