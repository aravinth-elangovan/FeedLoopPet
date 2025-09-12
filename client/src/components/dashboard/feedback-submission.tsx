import { useState } from 'react';
import { useAuthStore } from '@/store/auth';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, MessageSquare, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { apiRequest } from '@/lib/queryClient';

const categories = [
  { value: 'feature', label: 'Feature Request' },
  { value: 'bug', label: 'Bug Report' },
  { value: 'improvement', label: 'Improvement' },
  { value: 'question', label: 'Question' },
  { value: 'other', label: 'Other' }
];

interface FeedbackFormData {
  title: string;
  description: string;
  category: string;
  userEmail?: string;
  userName?: string;
}

export default function FeedbackSubmission() {
  const { currentWorkspace, token, user } = useAuthStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState<FeedbackFormData>({
    title: '',
    description: '',
    category: 'feature',
    userEmail: '',
    userName: ''
  });

  const submitFeedbackMutation = useMutation({
    mutationFn: async (data: FeedbackFormData) => {
      if (!currentWorkspace) throw new Error('No workspace selected');
      
      const payload = {
        title: data.title,
        description: data.description,
        category: data.category,
        ...(user ? {} : {
          userEmail: data.userEmail,
          userName: data.userName
        })
      };

      const response = await fetch(`/api/workspaces/${currentWorkspace.id}/feedback`, {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to submit feedback');
      }

      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Feedback Submitted",
        description: "Your feedback has been submitted and will be auto-categorized using AI.",
      });
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        category: 'feature',
        userEmail: '',
        userName: ''
      });
      setIsOpen(false);
      
      // Invalidate feedback queries to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/workspaces', currentWorkspace?.id, 'feedback'] });
    },
    onError: (error: any) => {
      toast({
        title: "Submission Failed",
        description: error.message || "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.description.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in both title and description.",
        variant: "destructive",
      });
      return;
    }

    if (!user && (!formData.userEmail || !formData.userName)) {
      toast({
        title: "Validation Error", 
        description: "Please provide your name and email for anonymous feedback.",
        variant: "destructive",
      });
      return;
    }

    submitFeedbackMutation.mutate(formData);
  };

  const isSubmitting = submitFeedbackMutation.isPending;

  return (
    <Card className="border-dashed border-2 border-border/50 hover:border-border/80 transition-colors">
      <CardHeader className="text-center">
        <CardTitle className="flex items-center justify-center space-x-2 text-lg">
          <MessageSquare className="w-5 h-5" />
          <span>Submit Feedback</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="text-center">
        <p className="text-muted-foreground mb-4">
          Share your thoughts, report bugs, or suggest new features
        </p>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="w-full" data-testid="button-submit-feedback">
              <Plus className="w-4 h-4 mr-2" />
              Submit New Feedback
            </Button>
          </DialogTrigger>
          
          <DialogContent className="sm:max-w-[500px]" data-testid="dialog-feedback-form">
            <DialogHeader>
              <DialogTitle>Submit Feedback</DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="feedback-title">Title *</Label>
                <Input
                  id="feedback-title"
                  placeholder="Brief summary of your feedback"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  required
                  data-testid="input-feedback-title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="feedback-description">Description *</Label>
                <Textarea
                  id="feedback-description"
                  placeholder="Detailed description of your feedback..."
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={4}
                  required
                  data-testid="textarea-feedback-description"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="feedback-category">Category</Label>
                <Select 
                  value={formData.category} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                >
                  <SelectTrigger data-testid="select-feedback-category">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {!user && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="feedback-name">Your Name *</Label>
                    <Input
                      id="feedback-name"
                      placeholder="Your name"
                      value={formData.userName}
                      onChange={(e) => setFormData(prev => ({ ...prev, userName: e.target.value }))}
                      required
                      data-testid="input-feedback-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="feedback-email">Your Email *</Label>
                    <Input
                      id="feedback-email"
                      type="email"
                      placeholder="your@email.com"
                      value={formData.userEmail}
                      onChange={(e) => setFormData(prev => ({ ...prev, userEmail: e.target.value }))}
                      required
                      data-testid="input-feedback-email"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsOpen(false)}
                  disabled={isSubmitting}
                  data-testid="button-feedback-cancel"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  data-testid="button-feedback-submit"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    'Submit Feedback'
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}