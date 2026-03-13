x<-15
y<-5
print(x+y)
print(x-y)
print(x/y)
print(x%%y)
print(x*y)
print(x<y)
print(x>y)
print(x==y)
print(x!=y)
a=TRUE
b=FALSE
print(a&b)
print(a|b)
print(!a)
#generating Sequence
s1=1:10
s2=seq(from=0,to=1,by=0.2)
print(s2)
#vector creation
vector=c(1,2,3,4,5,6)
print(vector[1])

#matrix
m=matrix(1:9,nrow=3)
print(m)

#Arrays
arr=array(1:8,dim=c(2,2,2))# two 2*2 matrix
#flow control statement
A=10
B=20
if(A>B){
  print("A is Bigger than B")
}
else{
  print("B is bigger than A")
}
#looping Statements
for( i in 1:10){
  print(i)
}
#for each loop
v=c(10,20,30,40,50,60,70)
for(i in v){
  print(i)
}

#While Loop
i=1
sum=0
while(i<=10){
  sum=sum+i
  i=i+1
}
print(sum)

