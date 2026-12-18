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

  @Column('text')
  content: string;

  @Column({ length: 255 })
  title: string;

  @Column({ length: 100, default: 'General' })
  category: string;

  @Column('text', { array: true, default: '{}' })
  tags: string[];

  @Column('text')
  explanation_my: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
